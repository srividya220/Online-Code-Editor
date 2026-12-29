import mongoose, { Schema, type Document, type Model } from "mongoose";
import { env } from "../config/env";
import { SUPPORTED_LANGUAGES, type SupportedLanguage } from "../config/languages";
import type { ExecutionStatus } from "../types";

export interface IExecution extends Document {
  _id: mongoose.Types.ObjectId;
  user: mongoose.Types.ObjectId;
  project?: mongoose.Types.ObjectId | null;
  codeFile?: mongoose.Types.ObjectId | null;
  projectName: string;
  language: SupportedLanguage;
  judge0LanguageId: number | null;
  languageName: string;
  sourceCode: string;
  stdin: string;
  status: ExecutionStatus;
  judge0StatusId: number | null;
  judge0StatusDescription: string;
  stdout: string;
  stderr: string;
  compileOutput: string;
  errorDetails: string;
  executionTime: number | null;
  memoryKb: number | null;
  createdAt: Date;
  updatedAt: Date;
}

const executionSchema = new Schema<IExecution>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    project: {
      type: Schema.Types.ObjectId,
      ref: "Project",
      default: null
    },
    codeFile: {
      type: Schema.Types.ObjectId,
      ref: "CodeFile",
      default: null
    },
    projectName: {
      type: String,
      trim: true,
      maxlength: 120,
      default: "Untitled"
    },
    language: {
      type: String,
      enum: SUPPORTED_LANGUAGES,
      required: true
    },
    judge0LanguageId: {
      type: Number,
      default: null
    },
    languageName: {
      type: String,
      default: ""
    },
    sourceCode: {
      type: String,
      required: true
    },
    stdin: {
      type: String,
      default: ""
    },
    status: {
      type: String,
      enum: [
        "Success",
        "Runtime error",
        "Compilation error",
        "Time Limit Exceeded",
        "System error",
        "Queued"
      ],
      required: true,
      default: "Queued"
    },
    judge0StatusId: {
      type: Number,
      default: null
    },
    judge0StatusDescription: {
      type: String,
      default: ""
    },
    stdout: {
      type: String,
      default: ""
    },
    stderr: {
      type: String,
      default: ""
    },
    compileOutput: {
      type: String,
      default: ""
    },
    errorDetails: {
      type: String,
      default: ""
    },
    executionTime: {
      type: Number,
      default: null
    },
    memoryKb: {
      type: Number,
      default: null
    }
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret: Record<string, unknown>) => {
        ret.id = String(ret._id);
        delete ret._id;
        delete ret.__v;
        return ret;
      }
    }
  }
);

executionSchema.index({ user: 1, createdAt: -1 });
executionSchema.index({ status: 1, createdAt: -1 });
executionSchema.index({ language: 1, createdAt: -1 });
executionSchema.index(
  { createdAt: 1 },
  { expireAfterSeconds: Math.floor(env.EXECUTION_RETENTION_DAYS * 24 * 60 * 60) }
);

export const Execution: Model<IExecution> =
  mongoose.models.Execution || mongoose.model<IExecution>("Execution", executionSchema);
