import {neon} from '@neondatabase/serverless'
import "dotenv/config";

//Conectar a la base de datos
export const sql = neon(process.env.DATABASE_URL)