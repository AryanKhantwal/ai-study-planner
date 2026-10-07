import mongoose from "mongoose";

const profileSchema = new mongoose.Schema(
  {
    course: { type: String, trim: true, maxlength: 80 },
    dailyHours: { type: Number, min: 0.5, max: 16 },
    preferredTime: { type: String, trim: true, maxlength: 40 },
    goal: { type: String, trim: true, maxlength: 40 },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    onboardingComplete: { type: Boolean, default: false },
    profile: { type: profileSchema, default: null },
  },
  { timestamps: true }
);

userSchema.methods.toPublic = function toPublic() {
  return {
    id: this._id.toString(),
    name: this.name,
    email: this.email,
    onboardingComplete: this.onboardingComplete,
    profile: this.profile || null,
    createdAt: this.createdAt,
  };
};

export default mongoose.model("User", userSchema);
