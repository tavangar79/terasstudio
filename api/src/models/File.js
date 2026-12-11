import mongoose from 'mongoose';

// Receipt images are saved inside MongoDB (no disk needed on the server).
const fileSchema = new mongoose.Schema(
  {
    data: Buffer,
    contentType: String,
  },
  { timestamps: true },
);

export const File = mongoose.model('File', fileSchema);
