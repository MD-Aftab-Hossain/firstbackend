const express = require("express")
require("dotenv").config()
const admin = require("firebase-admin");
const app = express()
const port = process.env.PORT || 3000
console.log(process.env)
const cors = require("cors")
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
app.use(cors())
app.use(express.json())



const serviceAccount = require("./mongodb-with-react-auth-firebase-adminsdk-fbsvc-1410608421.json");

admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
});


const logger = (req, res, next) => {
    console.log('logging information dao')
    next()
}

const checkfbtoken = async (req, res, next) => {
    console.log('fb checking', req.headers.authorization)
    if (!req.headers.authorization) {
        return res.status(401).send({ message: 'unauthorized access' })
    }
    const token = req.headers.authorization.split(' ')[1]
    if (!token) {
        return res.status(401).send({ message: 'unauthorized access' })
    }
    try {
        const info = await admin.auth().verifyIdToken(token)
        console.log('after check', info)
        req.tokener_email = info.email
        next()
    }
    catch {
        return res.status(401).send({ message: 'unauthorized access' })
    }
}

const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@aftabcluster.sr9zcvj.mongodb.net/?appName=aftabcluster`;

const client = new MongoClient(uri, {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
    }
})

async function run() {
    try {
        await client.connect()
        const dbthing = client.db('smartShop')

        const thingcollections = dbthing.collection('thing')
        const bidscollection = dbthing.collection('bids')
        const userscollection = dbthing.collection('users')

        app.post('/users', async (req, res) => {
            const newuser = req.body
            const result = await userscollection.insertOne(newuser)
            res.send(result)
        })


        app.post('/products', async (req, res) => {
            const newproduct = req.body
            const result = await thingcollections.insertOne(newproduct)
            res.send(result)
        })

        app.get('/products/:id', async (req, res) => {
            const id = req.params.id
            const query = { _id: id } //copy paste boshale evabe lekhte hobe
            //nahole {_id: new ObjectId(id)} lekhte hobe.
            const result = await thingcollections.findOne(query)
            res.send(result)
        })

        app.get('/products', async (req, res) => {
            console.log(req.query)
            const email = req.query.email
            const query = {}
            if (email) {
                query.email = email
            }
            const cursor = thingcollections.find(query)
            // const cursor  = thingcollections.find().sort({price:1}).skip(2).limit(5).project({price:1, name:1, _id:0})
            const result = await cursor.toArray()
            res.send(result)
        })
        app.get('/recent', async (req, res) => {
            const cursor = thingcollections.find().sort({ price: -1 }).limit(6)
            const result = await cursor.toArray()
            res.send(result)
        })


        app.patch('/products/:id', async (req, res) => {
            const id = req.params.id
            const obj = req.body
            const query = { _id: new ObjectId(id) }
            const newobj = {
                $set: obj
            }
            const result = await thingcollections.updateOne(query, newobj)
            res.send(result)
        })

        app.delete('/products/:id', async (req, res) => {
            const id = req.params.id
            const query = { _id: new ObjectId(id) }
            const result = await thingcollections.deleteOne(query)
            res.send(result)
        })

        app.get('/bids', logger, checkfbtoken, async (req, res) => {
            const email = req.query.email
            console.log(req.tokener_email)
            console.log(email)
            // console.log(req.headers)
            const query = {}
            if (email) {
                if (email !== req.tokener_email){
                    return res.status(403).send({message: 'forbidden access'})
                }
                query.userEmail = email
            }
            const cursor = bidscollection.find(query)
            const result = await cursor.toArray()
            return res.send(result)
        })

        app.get('/bids/ofproduct/:pid', async (req, res) => {
            const productID = req.params.pid
            const query = { productId: productID }
            const cursor = bidscollection.find(query).sort({ bidprice: -1 })
            const result = await cursor.toArray()
            res.send(result)
        })

        app.post('/bids', checkfbtoken, async (req, res) => {
            console.log('headers in bid post', req.headers)
            const query = req.body
            const result = await bidscollection.insertOne(query)
            res.send(result)
        })

        await client.db("admin").command({ ping: 1 })
        console.log('mongodb successfully connected')
    }
    finally {

    }
}
run().catch(console.dir)

app.get('/', (req, res) => {
    res.send('hello smart shop')
})

app.listen(port, () => {
    console.log('port is running')
})