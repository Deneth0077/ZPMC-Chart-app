import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db';
import Organization from '@/models/Organization';
import Node from '@/models/Node';

export async function GET() {
  try {
    await dbConnect();

    // 1. Clear database
    await Organization.deleteMany({});
    await Node.deleteMany({});

    // 2. Create the exact ZPMC Lanka nodes hierarchy from the diagram
    
    // Level 1: Directors (Executive Card)
    const directorsNode = await Node.create({
      title: 'Directors',
      manager: '',
      employeeCount: 0,
      description: 'ZPMC Lanka Board of Directors',
      departmentType: 'Executive',
      color: '#1c3d70',
      icon: 'Users',
      styleVariant: 'executive',
      parentId: null
    });

    // Level 2: General Manager (Executive Card)
    const gmNode = await Node.create({
      title: 'General Manager',
      manager: '',
      employeeCount: 0,
      description: 'Overall executive leadership.',
      departmentType: 'Executive',
      color: '#1c3d70',
      icon: 'User',
      styleVariant: 'executive',
      parentId: directorsNode._id
    });

    // Level 3: Deputy General Manager (Executive Card)
    const dgmNode = await Node.create({
      title: 'Deputy General Manager',
      manager: '',
      employeeCount: 0,
      description: 'Deputy executive lead.',
      departmentType: 'Executive',
      color: '#1c3d70',
      icon: 'UserCircle',
      styleVariant: 'executive',
      parentId: gmNode._id
    });

    // ==========================================
    // DIVISION 1: HCD - Engineering (Teal Theme)
    // ==========================================
    const engineeringNode = await Node.create({
      title: 'HCD - Engineering',
      manager: '',
      employeeCount: 0,
      description: 'Engineering Division Head.',
      departmentType: 'Engineering',
      color: '#0d9488',
      icon: 'Settings',
      styleVariant: 'department',
      parentId: dgmNode._id
    });

    const hpcSeNode = await Node.create({
      title: 'HPC-SE',
      manager: '',
      employeeCount: 0,
      departmentType: 'Engineering',
      color: '#0d9488',
      icon: 'Settings',
      styleVariant: 'sub-unit',
      parentId: engineeringNode._id
    });

    const assistantEngManager = await Node.create({
      title: 'Assistant Engineering Manager',
      manager: '',
      employeeCount: 0,
      departmentType: 'Engineering',
      color: '#0d9488',
      icon: 'Wrench',
      styleVariant: 'sub-unit',
      parentId: hpcSeNode._id
    });

    // Engineering -> Civil Dept (Solid Teal Header)
    const civilDept = await Node.create({
      title: 'Civil Dept.',
      manager: '',
      employeeCount: 0,
      departmentType: 'Engineering',
      color: '#0d9488',
      icon: 'Building2',
      styleVariant: 'team-header',
      parentId: assistantEngManager._id
    });

    // Civil Dept stacked children (stacked-item)
    const civilItems = [
      'Facility Maintenance Team',
      'Engineer 1',
      'AC Techs 07',
      'Painter / Helper / Fitter 04',
      'Mason 02',
      'Paverr 03'
    ];
    let lastCivilParent = civilDept._id;
    for (const item of civilItems) {
      const created = await Node.create({
        title: item,
        departmentType: 'Engineering',
        color: '#0d9488',
        styleVariant: 'stacked-item',
        parentId: lastCivilParent
      });
      lastCivilParent = created._id;
    }

    // Engineering -> Electrical Dept (Solid Teal Header)
    const electricalDept = await Node.create({
      title: 'Electrical Dept.',
      manager: '',
      employeeCount: 0,
      departmentType: 'Engineering',
      color: '#0d9488',
      icon: 'Zap',
      styleVariant: 'team-header',
      parentId: assistantEngManager._id
    });

    // Electrical Dept sub-units (Equipment Electrical, On Duty Shift Team)
    const equipElec = await Node.create({
      title: 'Equipment Electrical Team',
      departmentType: 'Engineering',
      color: '#0d9488',
      icon: 'Zap',
      styleVariant: 'sub-unit',
      parentId: electricalDept._id
    });
    const ee1 = await Node.create({
      title: 'Engineer 1',
      departmentType: 'Engineering',
      color: '#0d9488',
      styleVariant: 'stacked-item',
      parentId: equipElec._id
    });
    await Node.create({
      title: 'Electricians 11',
      departmentType: 'Engineering',
      color: '#0d9488',
      styleVariant: 'stacked-item',
      parentId: ee1._id
    });

    const shiftElec = await Node.create({
      title: 'On Duty - Shift Team',
      departmentType: 'Engineering',
      color: '#0d9488',
      icon: 'Zap',
      styleVariant: 'sub-unit',
      parentId: electricalDept._id
    });
    const se1 = await Node.create({
      title: 'Shift Engineers 03',
      departmentType: 'Engineering',
      color: '#0d9488',
      styleVariant: 'stacked-item',
      parentId: shiftElec._id
    });
    await Node.create({
      title: 'Electricians 09',
      departmentType: 'Engineering',
      color: '#0d9488',
      styleVariant: 'stacked-item',
      parentId: se1._id
    });

    // Engineering -> Mechanical Dept (Solid Teal Header)
    const mechanicalDept = await Node.create({
      title: 'Mechanical Dept.',
      manager: '',
      employeeCount: 0,
      departmentType: 'Engineering',
      color: '#0d9488',
      icon: 'Wrench',
      styleVariant: 'team-header',
      parentId: assistantEngManager._id
    });

    // Mechanical Dept stacked children
    const mechItems = [
      'Facility Maintenance Team',
      'Engineer 1',
      'Electricians 4',
      'B/V Techs 2',
      'M/ Techs 2'
    ];
    let lastMechParent = mechanicalDept._id;
    for (const item of mechItems) {
      const created = await Node.create({
        title: item,
        departmentType: 'Engineering',
        color: '#0d9488',
        styleVariant: 'stacked-item',
        parentId: lastMechParent
      });
      lastMechParent = created._id;
    }

    // ==========================================
    // DIVISION 2: HCD - HR & Administration (Purple Theme)
    // ==========================================
    const hrNode = await Node.create({
      title: 'HCD - HR & Administration',
      manager: '',
      employeeCount: 0,
      description: 'Human Resources Division Head.',
      departmentType: 'HR & Administration',
      color: '#7c3aed',
      icon: 'Users',
      styleVariant: 'department',
      parentId: dgmNode._id
    });

    const hrAsstMgr = await Node.create({
      title: 'Assistant Manager',
      manager: '',
      employeeCount: 0,
      departmentType: 'HR & Administration',
      color: '#7c3aed',
      icon: 'Users',
      styleVariant: 'sub-unit',
      parentId: hrNode._id
    });

    const hrSrExec = await Node.create({
      title: 'HR & Administration / Senior Executive',
      manager: '',
      employeeCount: 0,
      departmentType: 'HR & Administration',
      color: '#7c3aed',
      icon: 'Users',
      styleVariant: 'sub-unit',
      parentId: hrAsstMgr._id
    });

    await Node.create({
      title: 'HR / Admin Assistant',
      manager: '',
      employeeCount: 0,
      departmentType: 'HR & Administration',
      color: '#7c3aed',
      icon: 'Users',
      styleVariant: 'sub-unit',
      parentId: hrSrExec._id
    });

    // ==========================================
    // DIVISION 3: HCD - HSE (Orange Theme)
    // ==========================================
    const hseNode = await Node.create({
      title: 'HCD - HSE',
      manager: '',
      employeeCount: 0,
      description: 'HSE Division Head.',
      departmentType: 'HSE',
      color: '#ea580c',
      icon: 'Shield',
      styleVariant: 'department',
      parentId: dgmNode._id
    });

    const hseExec = await Node.create({
      title: 'HSE Executive',
      manager: '',
      employeeCount: 0,
      departmentType: 'HSE',
      color: '#ea580c',
      icon: 'Shield',
      styleVariant: 'sub-unit',
      parentId: hseNode._id
    });

    const safetyOfficer = await Node.create({
      title: 'Safety Officer',
      manager: '',
      employeeCount: 0,
      departmentType: 'HSE',
      color: '#ea580c',
      icon: 'Shield',
      styleVariant: 'sub-unit',
      parentId: hseExec._id
    });

    // HSE Teams (Solid Orange Header)
    // Team 1: Equipment (QC/RTG/PD) Team
    const equipTeam = await Node.create({
      title: 'Equipment (QC/RTG/PD) Team',
      departmentType: 'HSE',
      color: '#ea580c',
      icon: 'Truck',
      styleVariant: 'team-header',
      parentId: safetyOfficer._id
    });
    const eq1 = await Node.create({
      title: 'Engineer 1',
      departmentType: 'HSE',
      color: '#ea580c',
      styleVariant: 'stacked-item',
      parentId: equipTeam._id
    });
    const mt14 = await Node.create({
      title: 'Mech. Tech 14',
      departmentType: 'HSE',
      color: '#ea580c',
      styleVariant: 'stacked-item',
      parentId: eq1._id
    });
    await Node.create({
      title: 'Painters 2',
      departmentType: 'HSE',
      color: '#ea580c',
      styleVariant: 'stacked-item',
      parentId: mt14._id
    });

    // Team 2: Mobile Equipment Team
    const mobileTeam = await Node.create({
      title: 'Mobile Equipment Team',
      departmentType: 'HSE',
      color: '#ea580c',
      icon: 'Truck',
      styleVariant: 'team-header',
      parentId: safetyOfficer._id
    });
    const mobItems = [
      'Engineer 00',
      'Mech. Techs 1',
      'AC Techs 03',
      'Auto Elecs 04'
    ];
    let lastMobParent = mobileTeam._id;
    for (const item of mobItems) {
      const created = await Node.create({
        title: item,
        departmentType: 'HSE',
        color: '#ea580c',
        styleVariant: 'stacked-item',
        parentId: lastMobParent
      });
      lastMobParent = created._id;
    }

    // Team 3: On Duty - Shift Team
    const onDutyTeam = await Node.create({
      title: 'On Duty - Shift Team',
      departmentType: 'HSE',
      color: '#ea580c',
      icon: 'Clock',
      styleVariant: 'team-header',
      parentId: safetyOfficer._id
    });
    await Node.create({
      title: 'Mech. Tech 6',
      departmentType: 'HSE',
      color: '#ea580c',
      styleVariant: 'stacked-item',
      parentId: onDutyTeam._id
    });

    // Team 4: Facility Maintenance Team
    const facMaintTeam = await Node.create({
      title: 'Facility Maintenance Team',
      departmentType: 'HSE',
      color: '#ea580c',
      icon: 'Building2',
      styleVariant: 'team-header',
      parentId: safetyOfficer._id
    });
    const facItems = [
      'Foreman 1',
      'Driver 2',
      'Welders 5',
      'Fabricators 8'
    ];
    let lastFacParent = facMaintTeam._id;
    for (const item of facItems) {
      const created = await Node.create({
        title: item,
        departmentType: 'HSE',
        color: '#ea580c',
        styleVariant: 'stacked-item',
        parentId: lastFacParent
      });
      lastFacParent = created._id;
    }

    // ==========================================
    // DIVISION 4: HCD - Finance (Blue Theme)
    // ==========================================
    const financeNode = await Node.create({
      title: 'HCD - Finance',
      manager: '',
      employeeCount: 0,
      description: 'Finance Division Head.',
      departmentType: 'Finance',
      color: '#2563eb',
      icon: 'DollarSign',
      styleVariant: 'department',
      parentId: dgmNode._id
    });

    await Node.create({
      title: 'Accounts Executive (Assistant)',
      departmentType: 'Finance',
      color: '#2563eb',
      icon: 'DollarSign',
      styleVariant: 'sub-unit',
      parentId: financeNode._id
    });

    await Node.create({
      title: 'Procurement Executive /Purchasing Officer',
      departmentType: 'Finance',
      color: '#2563eb',
      icon: 'DollarSign',
      styleVariant: 'sub-unit',
      parentId: financeNode._id
    });

    // 3. Create/update the Organization Settings
    const organization = await Organization.findOneAndUpdate(
      {},
      {
        companyName: 'ZPMC Lanka (Private) Limited',
        logo: '', 
        theme: 'light',
        connectorStyle: 'smoothstep',
        connectorColor: '#1c3d70',
        rootNodes: [directorsNode._id]
      },
      { upsert: true, new: true }
    );

    return NextResponse.json({
      success: true,
      message: 'Exact ZPMC Lanka visual hierarchy seeded successfully with correct icons!',
      organization,
      nodesCount: 45
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
