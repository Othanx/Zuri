const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

const categories = [
  ["Women", "women", 10],
  ["Men", "men", 20],
  ["Kids", "kids", 30],
  ["Baby", "baby", 40],
  ["Clothing", "clothing", 50],
  ["Shoes & Sneakers", "shoes", 60],
  ["Bags & Handbags", "bags", 70],
  ["Jewellery & Watches", "jewellery", 80],
  ["Fashion Accessories", "fashion-accessories", 90],
  ["Sportswear", "sportswear", 100],
  ["Beauty & Personal Care", "beauty-personal-care", 110],
];

async function main() {
  for (const [name, slug, sortOrder] of categories) {
    await prisma.category.upsert({
      where: { slug },
      update: { name, sortOrder, isActive: true },
      create: { name, slug, sortOrder },
    });
  }
  console.log(`Seeded ${categories.length} ZURI shopping categories.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
