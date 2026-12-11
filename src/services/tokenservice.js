import jwt from 'jsonwebtoken'

// v2.5: tokens expire (default 7 days, change with TOKEN_EXPIRES=12h / 30d …)
const Createtoken = (data) => jwt.sign(data, process.env.TOKENSECRET, { expiresIn: process.env.TOKEN_EXPIRES || '7d' })

export { Createtoken }
