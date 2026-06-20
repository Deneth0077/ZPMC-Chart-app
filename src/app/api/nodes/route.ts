import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db';
import Node from '@/models/Node';
import Organization from '@/models/Organization';

export async function GET() {
  try {
    await dbConnect();
    const nodes = await Node.find().lean();
    return NextResponse.json({ success: true, nodes });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    await dbConnect();
    const data = await req.json();

    const parentId = data.parentId ? data.parentId : null;

    const node = await Node.create({
      title: data.title,
      manager: data.manager || '',
      employeeCount: data.employeeCount || 0,
      description: data.description || '',
      departmentType: data.departmentType || 'Engineering',
      color: data.color || '#3b82f6',
      icon: data.icon || 'Network',
      parentId: parentId,
      styleVariant: data.styleVariant || 'sub-unit'
    });

    // If it's a root node, register it under the Organization's rootNodes
    if (!parentId) {
      const organization = await Organization.findOne();
      if (organization) {
        if (!organization.rootNodes.includes(node._id as any)) {
          organization.rootNodes.push(node._id as any);
          await organization.save();
        }
      }
    }

    return NextResponse.json({ success: true, node });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
