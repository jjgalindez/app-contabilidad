import express from "express"
import dotenv from "dotenv"
import { sql } from "./config/db.js";
import rateLimiter from "./middleware/rateLimiter.js";

dotenv.config();

const app = express();

//middeware, es una funcion entre la solicitud y la respuesta
app.use(rateLimiter)
app.use(express.json())

app.use((req, res, next) => {
    console.log("Respuesta por el metodo", req.method);
    next()
})

const PORT = process.env.PORT || 5001;

async function initDB () {
    try{
        await sql`
        CREATE TABLE IF NOT EXISTS transactions(
        id SERIAL PRIMARY KEY,
        user_id VARCHAR(250) NOT NULL,
        title VARCHAR(250) NOT NULL,
        amount DECIMAL(10,2) NOT NULL,
        category VARCHAR(255) NOT NULL,
        created_at DATE NOT NULL DEFAULT CURRENT_DATE
        );`

        console.log("Database iniciada correctamente")
    }catch (error) {
        console.log("Error al iniciar la DB", error);
        process.exit(1) //el codigo del estado 1 significa fracaso, 0 exito

    }

}

app.get("/", (req, res) => {
    res.send("Esta trabajando")
})

app.get("/api/transactions/:userId", async (req, res) => {
    try{
        const {userId}=req.params;
        
        const transactions= await sql`
        SELECT * FROM transactions WHERE user_id = ${userId} ORDER BY created_at DESC
        `;

        res.status(200).json(transactions)

    }catch (error) {
        console.log("Error al obtener la transaccion", error)
        res.status(500).json({message:"Error interno Get"})
    }
})

//obtener solicitud y respuesta
app.post("/api/transactions", async (req, res) => {
    //titulo, categoria, user_id   desestructuracion
    try{
        const {title,amount,category,user_id} = req.body;

        if( !title || !user_id || !category || amount === undefined){
            return res.status(400).json({message:"Todos los campos son requeridos"})
        }

        const transaction =  await sql`
        INSERT INTO transactions(user_id,title,amount,category)
        VALUES (${user_id},${title},${amount},${category})
        RETURNING *
        `;

        console.log(transaction)
        res.status(201).json(transaction[0]);

    }catch(error){
        console.log("Error al crear la transaccion", error)
        res.status(500).json({message:"Error interno Post"})

    }
})

app.delete("/api/transactions/:id", async (req, res) => {
    try{
        const {id}= req.params;

        if(isNaN(parseInt(id))){
            return res.status(400).json({message:"Transaccion invalida ID"})
        }
        
        const result= await sql`
        DELETE FROM transactions WHERE id= ${id} RETURNING *
        `

        if(result.length === 0) {
            return res.status(400).json({message:"La transaccion no funciona"})
        }

        res.status(200).json({message:"Transaccion correcta"})

    }catch (error){
        console.log("Error al crear la transaccion", error)
        res.status(500).json({message:"Error interno Delete"})

    }
})

app.get("/api/transactions/summary/:userId", async (req, res) => {
    try{
        const {userId} = req.params;
        
        //Resultado de saldo
        const balanceResult = await sql`
        SELECT COALESCE(SUM(amount),0) as balance FROM transactions WHERE user_id = ${userId};
        `
        //Resultado de ingresos
        const incomeResult = await sql`
        SELECT COALESCE(SUM(amount), 0) as income FROM transactions
        WHERE user_id = ${userId} AND amount > 0
        `
        //Resultadod de gastos
        const expensesResult = await sql`
        SELECT COALESCE(SUM(amount), 0) as expenses FROM transactions
        WHERE user_id = ${userId} AND amount < 0
        `

        //income + exppense - amount

        res.status(200).json({
            balance: balanceResult[0].balance,
            income: incomeResult[0].income,
            expenses: expensesResult[0].expenses
        })


    }catch(error){
        console.log("Error al getting la suma", error)
        res.status(500).json({message:"Error interno get suma"})

    }
})



//escuchar conexion base de datos
initDB().then(() =>{
    app.listen(PORT, () => {
        console.log("Servidor cargando en el PORT:", PORT)
    })
})
