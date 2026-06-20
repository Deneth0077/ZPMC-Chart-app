import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db';
import Organization from '@/models/Organization';
import Node from '@/models/Node';
import mongoose from 'mongoose';

export async function GET() {
  try {
    await dbConnect();
    let organization = await Organization.findOne();

    if (!organization) {
      organization = await Organization.create({
        companyName: 'ZPMC Lanka',
        logo: '',
        theme: 'glass',
        connectorStyle: 'smoothstep',
        connectorColor: '#3b82f6',
        rootNodes: []
      });
    }

    return NextResponse.json({ success: true, organization });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    await dbConnect();
    const data = await req.json();

    let organization = await Organization.findOne();
    if (organization) {
      organization.companyName = data.companyName ?? organization.companyName;
      if (data.logo !== undefined) organization.logo = data.logo;
      organization.theme = data.theme ?? organization.theme;
      organization.connectorStyle = data.connectorStyle ?? organization.connectorStyle;
      organization.connectorColor = data.connectorColor ?? organization.connectorColor;
      if (data.rootNodes !== undefined) organization.rootNodes = data.rootNodes;
      await organization.save();
    } else {
      organization = await Organization.create(data);
    }

    return NextResponse.json({ success: true, organization });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// PUT handler to import/restore complete organization structures
export async function PUT(req: Request) {
  try {
    await dbConnect();
    const { nodes } = await req.json();

    if (!Array.isArray(nodes)) {
      return NextResponse.json({ success: false, error: 'Nodes must be an array' }, { status: 400 });
    }

    // 1. Wipe all existing nodes
    await Node.deleteMany({});

    // 2. Create ID mappings to map old imported IDs to new MongoDB ObjectIds
    const idMap = new Map<string, mongoose.Types.ObjectId>();
    nodes.forEach((node: any) => {
      idMap.set(node.id, new mongoose.Types.ObjectId());
    });

    // 3. Transform and insert new nodes
    const transformedNodes = nodes.map((node: any) => {
      const newId = idMap.get(node.id)!;
      const newParentId = node.parentId && idMap.has(node.parentId) 
        ? idMap.get(node.parentId)! 
        : null;

      return {
        _id: newId,
        title: node.title,
        manager: node.manager || '',
        employeeCount: node.employeeCount || 0,
        description: node.description || '',
        departmentType: node.departmentType || 'Engineering',
        color: node.color || '#3b82f6',
        icon: node.icon || 'Network',
        parentId: newParentId
      };
    });

    await Node.insertMany(transformedNodes);

    // 4. Update Organization settings with new root node IDs
    const rootNodeIds = transformedNodes
      .filter((n: any) => !n.parentId)
      .map((n: any) => n._id);

    let organization = await Organization.findOne();
    if (!organization) {
      organization = new Organization({
        companyName: 'ZPMC Lanka',
        logo: '',
        theme: 'glass',
        connectorStyle: 'smoothstep',
        connectorColor: '#3b82f6',
      });
    }

    organization.rootNodes = rootNodeIds;
    await organization.save();

    return NextResponse.json({ success: true, message: 'Organization restored successfully' });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
