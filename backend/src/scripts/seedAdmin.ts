import { connectDatabase, disconnectDatabase } from "../config/database";
import { env } from "../config/env";
import { User } from "../models/User";

async function seedAdmin(): Promise<void> {
  if (!env.MONGODB_URI) {
    throw new Error("MONGODB_URI must be set in backend/.env before seeding an admin.");
  }

  const email = env.ADMIN_EMAIL.trim().toLowerCase();
  const password = env.ADMIN_PASSWORD;
  const name = env.ADMIN_NAME.trim() || "System Admin";

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Set a valid ADMIN_EMAIL in backend/.env.");
  }
  if (!password || password.length < 10) {
    throw new Error("Set ADMIN_PASSWORD (at least 10 characters) in backend/.env.");
  }

  await connectDatabase();

  const existing = await User.findOne({ email }).select("+password");
  if (existing) {
    existing.name = name;
    existing.role = "admin";
    existing.isActive = true;
    existing.password = password;
    await existing.save();
    console.log(`[seed] Updated existing admin account: ${email}`);
  } else {
    await User.create({
      name,
      email,
      password,
      role: "admin",
      isActive: true
    });
    console.log(`[seed] Created admin account: ${email}`);
  }

  await disconnectDatabase();
}

seedAdmin().catch(async (err) => {
  console.error("[seed] Admin provisioning failed:", err.message || err);
  try {
    await disconnectDatabase();
  } catch {
    // Ignore disconnect errors during failure exit.
  }
  process.exit(1);
});
