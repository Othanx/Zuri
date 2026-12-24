import { NextRequest, NextResponse } from "next/server";
import { ProductStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function numberParam(value: string | null) {
  if (!value) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const query = params.get("q")?.trim();
  const category = params.get("category")?.trim();
  const boutique = params.get("boutique")?.trim();
  const colour = params.get("colour")?.trim();
  const size = params.get("size")?.trim();
  const minPrice = numberParam(params.get("minPrice"));
  const maxPrice = numberParam(params.get("maxPrice"));
  const take = Math.min(Math.max(Number(params.get("limit")) || 24, 1), 60);
  const page = Math.max(Number(params.get("page")) || 1, 1);
  const sort = params.get("sort");

  const where: Prisma.ProductWhereInput = {
    status: ProductStatus.ACTIVE,
    boutique: { status: "APPROVED" },
    ...(category ? { category: { slug: category } } : {}),
    ...(boutique ? { boutique: { slug: boutique, status: "APPROVED" } } : {}),
    ...(colour ? { colour: { contains: colour, mode: "insensitive" } } : {}),
    ...(size ? { variants: { some: { size: { equals: size, mode: "insensitive" }, isAvailable: true, stock: { gt: 0 } } } } : {}),
    ...(query ? {
      OR: [
        { name: { contains: query, mode: "insensitive" } },
        { brand: { contains: query, mode: "insensitive" } },
        { description: { contains: query, mode: "insensitive" } },
        { boutique: { name: { contains: query, mode: "insensitive" }, status: "APPROVED" } },
      ],
    } : {}),
    ...(minPrice !== undefined || maxPrice !== undefined ? {
      price: {
        ...(minPrice !== undefined ? { gte: new Prisma.Decimal(minPrice) } : {}),
        ...(maxPrice !== undefined ? { lte: new Prisma.Decimal(maxPrice) } : {}),
      },
    } : {}),
  };

  const orderBy: Prisma.ProductOrderByWithRelationInput =
    sort === "price_asc" ? { price: "asc" } :
    sort === "price_desc" ? { price: "desc" } :
    sort === "oldest" ? { createdAt: "asc" } :
    { publishedAt: "desc" };

  try {
    const [items, total] = await prisma.$transaction([
      prisma.product.findMany({
        where,
        orderBy,
        skip: (page - 1) * take,
        take,
        include: {
          images: { orderBy: { sortOrder: "asc" }, take: 1 },
          category: { select: { name: true, slug: true } },
          boutique: { select: { name: true, slug: true, isVerified: true, city: true } },
          variants: { where: { isAvailable: true, stock: { gt: 0 } }, select: { id: true, size: true, colour: true, stock: true } },
        },
      }),
      prisma.product.count({ where }),
    ]);

    return NextResponse.json({
      data: items.map((product) => ({
        ...product,
        price: product.price.toString(),
        compareAtPrice: product.compareAtPrice?.toString() ?? null,
      })),
      pagination: { page, limit: take, total, pages: Math.ceil(total / take) },
    }, {
      headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120" },
    });
  } catch (error) {
    console.error("GET /api/products failed", error);
    return NextResponse.json(
      { error: "Product catalogue is temporarily unavailable. Please try again shortly." },
      { status: 503 },
    );
  }
}
