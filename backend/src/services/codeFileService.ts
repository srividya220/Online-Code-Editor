import type { SupportedLanguage } from "../config/languages";
import { CodeFile } from "../models/CodeFile";
import { Project } from "../models/Project";
import { AppError } from "../utils/AppError";

function formatCodeFile(file: {
  _id: { toString(): string };
  owner: { toString(): string };
  project: { toString(): string };
  name: string;
  language: SupportedLanguage;
  content: string;
  isEntry: boolean;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    id: file._id.toString(),
    ownerId: file.owner.toString(),
    projectId: file.project.toString(),
    name: file.name,
    language: file.language,
    content: file.content,
    isEntry: file.isEntry,
    createdAt: file.createdAt,
    updatedAt: file.updatedAt
  };
}

export async function createCodeFile(
  ownerId: string,
  input: {
    projectId: string;
    name: string;
    language: SupportedLanguage;
    content: string;
    isEntry?: boolean;
  }
) {
  const project = await Project.findOne({ _id: input.projectId, owner: ownerId });
  if (!project) {
    throw new AppError("Project not found.", 404, "PROJECT_NOT_FOUND");
  }

  const existing = await CodeFile.findOne({
    project: project._id,
    name: input.name
  });
  if (existing) {
    throw new AppError(
      `A file named "${input.name}" already exists in this project.`,
      409,
      "DUPLICATE_FILE_NAME"
    );
  }

  if (input.isEntry) {
    await CodeFile.updateMany(
      { project: project._id, owner: ownerId },
      { $set: { isEntry: false } }
    );
  }

  const file = await CodeFile.create({
    owner: ownerId,
    project: project._id,
    name: input.name,
    language: input.language,
    content: input.content,
    isEntry: Boolean(input.isEntry)
  });

  project.updatedAt = new Date();
  await project.save();

  return formatCodeFile(file);
}

export async function listCodeFiles(
  ownerId: string,
  query: {
    projectId?: string;
    language?: SupportedLanguage;
  }
) {
  const filter: Record<string, unknown> = { owner: ownerId };
  if (query.projectId) {
    const project = await Project.findOne({ _id: query.projectId, owner: ownerId });
    if (!project) {
      throw new AppError("Project not found.", 404, "PROJECT_NOT_FOUND");
    }
    filter.project = query.projectId;
  }
  if (query.language) {
    filter.language = query.language;
  }

  const files = await CodeFile.find(filter).sort({ isEntry: -1, updatedAt: -1 });
  return files.map(formatCodeFile);
}

export async function getCodeFileById(ownerId: string, fileId: string) {
  const file = await CodeFile.findOne({ _id: fileId, owner: ownerId });
  if (!file) {
    throw new AppError("Code file not found.", 404, "CODE_FILE_NOT_FOUND");
  }
  return formatCodeFile(file);
}

export async function updateCodeFile(
  ownerId: string,
  fileId: string,
  input: {
    name?: string;
    language?: SupportedLanguage;
    content?: string;
    isEntry?: boolean;
  }
) {
  const file = await CodeFile.findOne({ _id: fileId, owner: ownerId });
  if (!file) {
    throw new AppError("Code file not found.", 404, "CODE_FILE_NOT_FOUND");
  }

  if (input.name && input.name !== file.name) {
    const duplicate = await CodeFile.findOne({
      project: file.project,
      name: input.name,
      _id: { $ne: file._id }
    });
    if (duplicate) {
      throw new AppError(
        `A file named "${input.name}" already exists in this project.`,
        409,
        "DUPLICATE_FILE_NAME"
      );
    }
    file.name = input.name;
  }

  if (input.language !== undefined) file.language = input.language;
  if (input.content !== undefined) file.content = input.content;

  if (input.isEntry === true) {
    await CodeFile.updateMany(
      { project: file.project, owner: ownerId, _id: { $ne: file._id } },
      { $set: { isEntry: false } }
    );
    file.isEntry = true;
  } else if (input.isEntry === false) {
    file.isEntry = false;
  }

  await file.save();

  await Project.updateOne(
    { _id: file.project, owner: ownerId },
    { $set: { updatedAt: new Date() } }
  );

  return formatCodeFile(file);
}

export async function deleteCodeFile(ownerId: string, fileId: string) {
  const file = await CodeFile.findOneAndDelete({ _id: fileId, owner: ownerId });
  if (!file) {
    throw new AppError("Code file not found.", 404, "CODE_FILE_NOT_FOUND");
  }

  // Ensure another file in the project becomes entry if the deleted one was entry
  if (file.isEntry) {
    const nextFile = await CodeFile.findOne({
      project: file.project,
      owner: ownerId
    }).sort({ createdAt: 1 });
    if (nextFile) {
      nextFile.isEntry = true;
      await nextFile.save();
    }
  }

  return { id: file._id.toString(), deleted: true };
}
