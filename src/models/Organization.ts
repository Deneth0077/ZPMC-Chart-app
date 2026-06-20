import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IOrganization extends Document {
  companyName: string;
  logo?: string;
  theme: string;
  connectorStyle: string;
  connectorColor: string;
  rootNodes: mongoose.Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const OrganizationSchema = new Schema<IOrganization>(
  {
    companyName: { type: String, required: true, default: 'ZPMC Lanka' },
    logo: { type: String, default: '' },
    theme: { type: String, default: 'glass', enum: ['light', 'dark', 'glass'] },
    connectorStyle: { type: String, default: 'smoothstep', enum: ['smoothstep', 'straight', 'step', 'bezier'] },
    connectorColor: { type: String, default: '#3b82f6' },
    rootNodes: [{ type: Schema.Types.ObjectId, ref: 'Node' }]
  },
  { timestamps: true }
);

// Prevent compiling model multiple times
const Organization: Model<IOrganization> =
  mongoose.models.Organization || mongoose.model<IOrganization>('Organization', OrganizationSchema);

export default Organization;
