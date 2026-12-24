import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const categories = await prisma.category.findMany({
      where: { isActive: true, parentId: null },
      orderBy: { sortOrder: "asc" },
      include: {
        children: {
          where: { isActive: true },
          orderBy: { sortOrder: "asc" },
          select: { id: true, name: true, slug: true, imageUrl: true },
        },
      },
      select: {
        id: true, name: true, slug: true, imageUrl: true, children: true,
      },
    });
    return NextResponse.json({ data: categories }, {
      headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=900" },
    });
  } catch (error) {
    console.error("GET /api/categories failed", error);
    return NextResponse.json({ error: "Categories are temporarily unavailable." }, { status: 503 });
  }
}
