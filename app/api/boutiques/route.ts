import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const take = Math.min(Math.max(Number(params.get("limit")) || 18, 1), 48);
  const query = params.get("q")?.trim();

  try {
    const data = await prisma.boutique.findMany({
      where: {
        status: "APPROVED",
        ...(query ? { name: { contains: query, mode: "insensitive" } } : {}),
      },
      orderBy: [{ isVerified: "desc" }, { createdAt: "desc" }],
      take,
      select: {
        id: true, name: true, slug: true, description: true, logoUrl: true,
        coverUrl: true, city: true, district: true, isVerified: true,
        _count: { select: { products: { where: { status: "ACTIVE" } } } },
      },
    });
    return NextResponse.json({ data }, {
      headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" },
    });
  } catch (error) {
    console.error("GET /api/boutiques failed", error);
    return NextResponse.json({ error: "Boutiques are temporarily unavailable." }, { status: 503 });
  }
}
