import mongoose, { Schema, type Document, type Model } from "mongoose";
import { SUPPORTED_LANGUAGES, type SupportedLanguage } from "../config/languages";

export interface ICodeFile extends Document {
  _id: mongoose.Types.ObjectId;
  owner: mongoose.Types.ObjectId;
  project: mongoose.Types.ObjectId;
  name: string;
  language: SupportedLanguage;
  content: string;
  isEntry: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const codeFileSchema = new Schema<ICodeFile>(
  {
    owner: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    project: {
      type: Schema.Types.ObjectId,
      ref: "Project",
      required: true,
      index: true
    },
    name: {
      type: String,
      required: [true, "File name is required"],
      trim: true,
      minlength: [1, "File name is required"],
      maxlength: [120, "File name cannot exceed 120 characters"]
    },
    language: {
      type: String,
      enum: SUPPORTED_LANGUAGES,
      required: true,
      default: "python"
    },
    content: {
      type: String,
      default: "",
      maxlength: [120000, "Source code exceeds the maximum allowed size"]
    },
    isEntry: {
      type: Boolean,
      default: false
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

codeFileSchema.index({ project: 1, name: 1 }, { unique: true });
codeFileSchema.index({ owner: 1, updatedAt: -1 });

export const CodeFile: Model<ICodeFile> =
  mongoose.models.CodeFile || mongoose.model<ICodeFile>("CodeFile", codeFileSchema);
