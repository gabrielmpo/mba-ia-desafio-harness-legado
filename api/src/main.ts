import { createApp } from './http/app'
import { createContainer } from './container'
import { env } from './config/env'

const app = createApp(createContainer())

app.listen(env.PORT, () => {
  console.log(`API rodando em http://localhost:${env.PORT}`)
})
