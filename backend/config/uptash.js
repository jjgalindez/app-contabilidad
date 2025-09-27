import "dotenv/config"
import { Redis } from '@upstash/redis'
import {Ratelimit} from '@upstash/ratelimit'



// Conexión a Redis desde las variables de entorno UPSTASH_REDIS_REST_URL y UPSTASH_REDIS_REST_TOKEN
const redis = Redis.fromEnv();

// Crear rate limiter con ventana deslizante de 3 solicitudes por 60 segundos
const ratelimite = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(3,"60 s"),
  analytics: true,
})
 export default ratelimite;