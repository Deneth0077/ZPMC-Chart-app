import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db';
import Node from '@/models/Node';
import Organization from '@/models/Organization';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await dbConnect();
    const node = await Node.findById(id).lean();
    if (!node) {
      return NextResponse.json({ success: false, error: 'Node not found' }, { status: 404 });
    }
    return NextResponse.json({ success: true, node });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user.role !== 'Super Admin' && session.user.role !== 'Admin')) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    await dbConnect();
    const data = await req.json();

    const node = await Node.findById(id);
    if (!node) {
      return NextResponse.json({ success: false, error: 'Node not found' }, { status: 404 });
    }

    const oldParentId = node.parentId?.toString() || null;
    const newParentId = data.parentId === undefined ? oldParentId : (data.parentId ? data.parentId : null);

    // Update fields
    node.title = data.title ?? node.title;
    node.manager = data.manager ?? node.manager;
    node.employeeCount = data.employeeCount ?? node.employeeCount;
    node.description = data.description ?? node.description;
    node.departmentType = data.departmentType ?? node.departmentType;
    node.color = data.color ?? node.color;
    node.icon = data.icon ?? node.icon;
    node.parentId = newParentId;

    await node.save();

    // Handle rootNodes updates in Organization if parent changed
    if (oldParentId !== newParentId) {
      const organization = await Organization.findOne();
      if (organization) {
        // If it was a root node and is no longer one
        if (!oldParentId && newParentId) {
          organization.rootNodes = organization.rootNodes.filter(
            (rid) => rid.toString() !== id
          );
          await organization.save();
        }
        // If it became a root node and wasn't one
        else if (oldParentId && !newParentId) {
          if (!organization.rootNodes.some((rid) => rid.toString() === id)) {
            organization.rootNodes.push(node._id as any);
            await organization.save();
          }
        }
      }
    }

    return NextResponse.json({ success: true, node });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user.role !== 'Super Admin' && session.user.role !== 'Admin')) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    await dbConnect();

    const node = await Node.findById(id);
    if (!node) {
      return NextResponse.json({ success: false, error: 'Node not found' }, { status: 404 });
    }

    const parentId = node.parentId ? node.parentId.toString() : null;

    // Reparent immediate children of this node to this node's parent
    const children = await Node.find({ parentId: node._id });
    for (const child of children) {
      child.parentId = parentId as any; // If parentId is null, child becomes a root node
      await child.save();
    }

    const organization = await Organization.findOne();
    if (organization) {
      // Remove deleted node from rootNodes
      organization.rootNodes = organization.rootNodes.filter(
        (rid) => rid.toString() !== id
      );

      // If deleted node was root, add its direct children as new root nodes
      if (!parentId && children.length > 0) {
        for (const child of children) {
          if (!organization.rootNodes.some((rid) => rid.toString() === child._id.toString())) {
            organization.rootNodes.push(child._id as any);
          }
        }
      }
      await organization.save();
    }

    await Node.findByIdAndDelete(id);

    return NextResponse.json({
      success: true,
      message: 'Node deleted and children reparented successfully',
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
