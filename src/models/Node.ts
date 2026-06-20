import mongoose, { Schema, Document, Model } from 'mongoose';

export interface INode extends Document {
  title: string;
  manager?: string;
  employeeCount?: number;
  description?: string;
  departmentType?: string;
  color?: string;
  icon?: string;
  parentId?: mongoose.Types.ObjectId | null;
  styleVariant?: string;
  createdAt: Date;
  updatedAt: Date;
}

const NodeSchema = new Schema<INode>(
  {
    title: { type: String, required: true },
    manager: { type: String, default: '' },
    employeeCount: { type: Number, default: 0 },
    description: { type: String, default: '' },
    departmentType: { type: String, default: 'Engineering' },
    color: { type: String, default: '#3b82f6' },
    icon: { type: String, default: 'Network' },
    parentId: { type: Schema.Types.ObjectId, ref: 'Node', default: null },
    styleVariant: { type: String, default: 'sub-unit', enum: ['executive', 'department', 'sub-unit', 'team-header', 'stacked-item'] }
  },
  { timestamps: true }
);

const Node: Model<INode> =
  mongoose.models.Node || mongoose.model<INode>('Node', NodeSchema);

export default Node;
