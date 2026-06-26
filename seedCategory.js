const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function main() {
  const categories = await prisma.category.createMany({
    data: [
      { name: '数码电子' },
      { name: '服饰鞋包' },
      { name: '食品饮料' },
      { name: '家居生活' },
    ]
  })
  console.log('分类创建成功：', categories)
}

main()