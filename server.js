const express = require('express')
const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const cors = require('cors')

const app = express()
//创建一个实例，后面所有 prisma.user.create、prisma.user.findUnique 都是通过它来操作数据库。
const prisma = new PrismaClient()
//secret值是自己随便定义的字符
const SECRET = 'minishop_secret_key'

//cors() 就是告诉浏览器："这个后端允许被其他端口的网页访问"，解除这个限制。
app.use(cors())
//必须写这个，让后端能读懂前端发来的json数据
app.use(express.json())

// 注册
//role用来区分商家与用户
app.post('/api/register', async (req, res) => {
  const { username, password, role } = req.body

  // 检查角色是否合法
  if (role !== 'customer' && role !== 'merchant') {
    return res.status(400).json({ message: 'role必须是customer或merchant' })
  }

  const exists = await prisma.user.findUnique({ where: { username } })
  if (exists) return res.status(400).json({ message: '用户名已存在' })
//bcrypt.hash注册时把密码加密成一串乱码存入数据库
//bcrypt.compare登录时把用户输入的密码和数据库的密码对比
  const hashed = await bcrypt.hash(password, 10)
  const user = await prisma.user.create({
    data: { username, password: hashed, role }
  })

  res.json({ message: '注册成功', userId: user.id, role: user.role })
})

// 登录
app.post('/api/login', async (req, res) => {
  const { username, password } = req.body

  const user = await prisma.user.findUnique({ where: { username } })
  if (!user) return res.status(400).json({ message: '用户不存在' })

  const valid = await bcrypt.compare(password, user.password)
  if (!valid) return res.status(400).json({ message: '密码错误' })

  const token = jwt.sign(
    { id: user.id, username: user.username, role: user.role },
    SECRET,
    { expiresIn: '7d' }
  )

  res.json({ message: '登录成功', token, role: user.role })
})

app.listen(3001, () => {
  console.log('MiniShop server running on port 3001')
})