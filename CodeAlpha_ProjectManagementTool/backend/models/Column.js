import mongoose from 'mongoose';

const columnSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Column title is required'],
      trim: true,
      maxlength: [60, 'Column title is too long'],
    },
    order: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

columnSchema.index({ projectId: 1, order: 1 });

const Column = mongoose.model('Column', columnSchema);

export default Column;
