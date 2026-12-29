import mongoose, { Schema, type Document, type Model } from "mongoose";
import { SUPPORTED_LANGUAGES, type SupportedLanguage } from "../config/languages";

export interface IProject extends Document {
  _id: mongoose.Types.ObjectId;
  owner: mongoose.Types.ObjectId;
  name: string;
  description: string;
  folder: string;
  language: SupportedLanguage;
  createdAt: Date;
  updatedAt: Date;
}

const projectSchema = new Schema<IProject>(
  {
    owner: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    name: {
      type: String,
      required: [true, "Project name is required"],
      trim: true,
      minlength: [1, "Project name is required"],
      maxlength: [100, "Project name cannot exceed 100 characters"]
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, "Description cannot exceed 500 characters"],
      default: ""
    },
    folder: {
      type: String,
      trim: true,
      maxlength: [60, "Folder name cannot exceed 60 characters"],
      default: "Personal"
    },
    language: {
      type: String,
      enum: SUPPORTED_LANGUAGES,
      required: true,
      default: "python"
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

projectSchema.index({ owner: 1, updatedAt: -1 });
projectSchema.index({ owner: 1, name: 1 });

export const Project: Model<IProject> =
  mongoose.models.Project || mongoose.model<IProject>("Project", projectSchema);
