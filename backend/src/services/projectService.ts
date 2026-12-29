import { LANGUAGE_CONFIGS, STARTER_CODE, type SupportedLanguage } from "../config/languages";
import { CodeFile } from "../models/CodeFile";
import { Project } from "../models/Project";
import { AppError } from "../utils/AppError";

function formatProject(
  project: {
    _id: { toString(): string };
    owner: { toString(): string };
    name: string;
    description: string;
    folder: string;
    language: SupportedLanguage;
    createdAt: Date;
    updatedAt: Date;
  },
  extra?: { code?: string; fileCount?: number; entryFileId?: string | null }
) {
  return {
    id: project._id.toString(),
    ownerId: project.owner.toString(),
    name: project.name,
    description: project.description,
    folder: project.folder,
    language: project.language,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
    ...(extra?.code !== undefined ? { code: extra.code } : {}),
    ...(extra?.fileCount !== undefined ? { fileCount: extra.fileCount } : {}),
    ...(extra?.entryFileId !== undefined ? { entryFileId: extra.entryFileId } : {})
  };
}

export async function createProject(
  ownerId: string,
  input: {
    name: string;
    description?: string;
    folder?: string;
    language: SupportedLanguage;
    code?: string;
  }
) {
  const project = await Project.create({
    owner: ownerId,
    name: input.name,
    description: input.description || "",
    folder: input.folder || "Personal",
    language: input.language
  });

  const langCfg = LANGUAGE_CONFIGS[input.language];
  const initialContent =
    input.code !== undefined ? input.code : STARTER_CODE[input.language];

  const entryFile = await CodeFile.create({
    owner: ownerId,
    project: project._id,
    name: langCfg.defaultFileName,
    language: input.language,
    content: initialContent,
    isEntry: true
  });

  return {
    ...formatProject(project, {
      code: entryFile.content,
      fileCount: 1,
      entryFileId: entryFile._id.toString()
    }),
    files: [
      {
        id: entryFile._id.toString(),
        projectId: project._id.toString(),
        name: entryFile.name,
        language: entryFile.language,
        content: entryFile.content,
        isEntry: entryFile.isEntry,
        createdAt: entryFile.createdAt,
        updatedAt: entryFile.updatedAt
      }
    ]
  };
}

export async function listProjects(
  ownerId: string,
  query: {
    search?: string;
    language?: SupportedLanguage;
    folder?: string;
    page: number;
    limit: number;
  }
) {
  const filter: Record<string, unknown> = { owner: ownerId };
  if (query.language) filter.language = query.language;
  if (query.folder) filter.folder = query.folder;
  if (query.search) {
    const escaped = query.search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [
      { name: { $regex: escaped, $options: "i" } },
      { folder: { $regex: escaped, $options: "i" } },
      { description: { $regex: escaped, $options: "i" } }
    ];
  }

  const skip = (query.page - 1) * query.limit;
  const [projects, total] = await Promise.all([
    Project.find(filter).sort({ updatedAt: -1 }).skip(skip).limit(query.limit),
    Project.countDocuments(filter)
  ]);

  const projectIds = projects.map((p) => p._id);
  const files = await CodeFile.find({
    project: { $in: projectIds },
    owner: ownerId
  })
    .select("project isEntry content language updatedAt")
    .sort({ isEntry: -1, createdAt: 1 });

  const fileMeta = new Map<
    string,
    { count: number; entryContent: string; entryFileId: string | null }
  >();

  for (const file of files) {
    const key = file.project.toString();
    const existing = fileMeta.get(key);
    if (!existing) {
      fileMeta.set(key, {
        count: 1,
        entryContent: file.content,
        entryFileId: file._id.toString()
      });
    } else {
      existing.count += 1;
      if (file.isEntry) {
        existing.entryContent = file.content;
        existing.entryFileId = file._id.toString();
      }
    }
  }

  return {
    items: projects.map((p) => {
      const meta = fileMeta.get(p._id.toString());
      return formatProject(p, {
        code: meta?.entryContent ?? "",
        fileCount: meta?.count ?? 0,
        entryFileId: meta?.entryFileId ?? null
      });
    }),
    pagination: {
      total,
      page: query.page,
      limit: query.limit,
      pages: Math.ceil(total / query.limit) || 1
    }
  };
}

export async function getProjectById(ownerId: string, projectId: string) {
  const project = await Project.findOne({ _id: projectId, owner: ownerId });
  if (!project) {
    throw new AppError("Project not found.", 404, "PROJECT_NOT_FOUND");
  }

  const files = await CodeFile.find({ project: project._id, owner: ownerId }).sort({
    isEntry: -1,
    createdAt: 1
  });

  const entryFile = files.find((f) => f.isEntry) || files[0];

  return {
    ...formatProject(project, {
      code: entryFile?.content ?? "",
      fileCount: files.length,
      entryFileId: entryFile ? entryFile._id.toString() : null
    }),
    files: files.map((file) => ({
      id: file._id.toString(),
      projectId: project._id.toString(),
      name: file.name,
      language: file.language,
      content: file.content,
      isEntry: file.isEntry,
      createdAt: file.createdAt,
      updatedAt: file.updatedAt
    }))
  };
}

export async function updateProject(
  ownerId: string,
  projectId: string,
  input: {
    name?: string;
    description?: string;
    folder?: string;
    language?: SupportedLanguage;
  }
) {
  const project = await Project.findOne({ _id: projectId, owner: ownerId });
  if (!project) {
    throw new AppError("Project not found.", 404, "PROJECT_NOT_FOUND");
  }

  if (input.name !== undefined) project.name = input.name;
  if (input.description !== undefined) project.description = input.description;
  if (input.folder !== undefined) project.folder = input.folder;
  if (input.language !== undefined) project.language = input.language;

  await project.save();

  const fileCount = await CodeFile.countDocuments({ project: project._id, owner: ownerId });
  return formatProject(project, { fileCount });
}

export async function deleteProject(ownerId: string, projectId: string) {
  const project = await Project.findOneAndDelete({ _id: projectId, owner: ownerId });
  if (!project) {
    throw new AppError("Project not found.", 404, "PROJECT_NOT_FOUND");
  }

  // Cascade delete code files belonging to this project
  await CodeFile.deleteMany({ project: project._id, owner: ownerId });

  return { id: project._id.toString(), deleted: true };
}
