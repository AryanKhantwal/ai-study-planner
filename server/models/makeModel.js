import mongoose from "mongoose";

export function makeModel(name, definition, extraIndexes = []) {
  const schema = new mongoose.Schema(
    {
      user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
      id: { type: String, required: true, match: /^[\w-]{8,64}$/ },
      ...definition,
    },
    { timestamps: true, id: false }
  );

  schema.index({ user: 1, id: 1 }, { unique: true });
  extraIndexes.forEach((idx) => schema.index(...idx));

  schema.set("toJSON", {
    transform(_doc, ret) {
      delete ret._id;
      delete ret.__v;
      delete ret.user;
      return ret;
    },
  });

  return mongoose.model(name, schema);
}
