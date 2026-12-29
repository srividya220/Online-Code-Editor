import { User, type IUser } from "../models/User";
import { AppError } from "../utils/AppError";
import { signAccessToken } from "../utils/jwt";

function serializeUser(user: IUser) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    preferences: user.preferences,
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt
  };
}

export async function registerUser(input: {
  name: string;
  email: string;
  password: string;
}) {
  const existing = await User.findOne({ email: input.email.toLowerCase() });
  if (existing) {
    throw new AppError(
      "An account with this email address already exists.",
      409,
      "EMAIL_ALREADY_EXISTS"
    );
  }

  // Always force role="user" on public registration to prevent privilege escalation.
  const user = await User.create({
    name: input.name,
    email: input.email.toLowerCase(),
    password: input.password,
    role: "user",
    isActive: true,
    lastLoginAt: new Date()
  });

  const token = signAccessToken({
    id: user._id.toString(),
    role: user.role,
    email: user.email
  });

  return { token, user: serializeUser(user) };
}

export async function loginUser(input: { email: string; password: string }) {
  const user = await User.findOne({ email: input.email.toLowerCase() }).select("+password");

  if (!user) {
    throw new AppError("Invalid email or password.", 401, "INVALID_CREDENTIALS");
  }

  const validPassword = await user.comparePassword(input.password);
  if (!validPassword) {
    throw new AppError("Invalid email or password.", 401, "INVALID_CREDENTIALS");
  }

  if (!user.isActive) {
    throw new AppError(
      "Your account has been deactivated. Contact an administrator.",
      403,
      "ACCOUNT_DEACTIVATED"
    );
  }

  user.lastLoginAt = new Date();
  await user.save();

  const token = signAccessToken({
    id: user._id.toString(),
    role: user.role,
    email: user.email
  });

  return { token, user: serializeUser(user) };
}

export async function getUserProfile(userId: string) {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError("User not found.", 404, "USER_NOT_FOUND");
  }
  return serializeUser(user);
}

export async function updateUserProfile(
  userId: string,
  input: {
    name?: string;
    preferences?: Partial<{
      theme: "light" | "dark";
      autocomplete: boolean;
      editorFontSize: number;
      preferredLanguage: "python" | "javascript" | "typescript" | "java" | "c" | "cpp";
    }>;
  }
) {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError("User not found.", 404, "USER_NOT_FOUND");
  }

  if (input.name !== undefined) {
    user.name = input.name;
  }

  if (input.preferences) {
    user.preferences = {
      theme: input.preferences.theme ?? user.preferences.theme,
      autocomplete: input.preferences.autocomplete ?? user.preferences.autocomplete,
      editorFontSize: input.preferences.editorFontSize ?? user.preferences.editorFontSize,
      preferredLanguage:
        input.preferences.preferredLanguage ?? user.preferences.preferredLanguage
    };
  }

  await user.save();
  return serializeUser(user);
}
