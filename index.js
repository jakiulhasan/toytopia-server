const express = require("express");
const cors = require("cors");
require("dotenv").config();
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
const app = express();
const port = process.env.PORT || 3000;

// middleware
app.use(cors());
app.use(express.json());

const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.8gmleuq.mongodb.net/?appName=Cluster0`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

app.get("/", (req, res) => {
  res.send("Online learning platform server is running");
});

async function run() {
  try {
    // Connect the client to the server	(optional starting in v4.7)
    // await client.connect();
    const db = client.db("toytopi");
    const toys = db.collection("toys_details");
    const cartAddedItem = db.collection("cartItems");
    const ordersCollection = db.collection("orders");

    // Users Apis
    app.get("/toys", async (req, res) => {
      try {
        const cursor = toys.find();
        const result = await cursor.toArray();
        res.send(result);
      } catch (error) {
        console.log(error);
        res.status(500).json({ error: "Internal Server Error" });
      }
    });

    app.post("/add-to-cart", async (req, res) => {
      try {
        const { toyId, email, quantity } = req.body;

        // Check if this toy for this user already exists
        const existingItem = await cartAddedItem.findOne({ toyId, email });

        if (existingItem) {
          // If exists → add to current quantity
          const updatedQuantity = existingItem.quantity + quantity;

          const result = await cartAddedItem.updateOne(
            { toyId, email },
            { $set: { quantity: updatedQuantity } }
          );

          return res.send({
            message: "Quantity updated successfully",
            updated: true,
            result,
          });
        }

        // If no existing item → insert new
        const result = await cartAddedItem.insertOne({
          toyId,
          email,
          quantity,
        });

        res.send({
          message: "Item added to cart",
          updated: false,
          result,
        });
      } catch (error) {
        console.log(error);
        res.status(500).json({ error: "Internal Server Error" });
      }
    });

    app.get("/my-cart", async (req, res) => {
      try {
        const email = req.query.email;
        const result = await cartAddedItem.find({ email }).toArray();
        res.send(result);
      } catch (error) {
        console.log(error);
        res.status(500).json({ error: "Internal Server Error" });
      }
    });

    app.get("/myorders", async (req, res) => {
      try {
        const email = req.query.email;
        const result = await ordersCollection.find({ email }).toArray();
        res.send(result);
      } catch (error) {
        console.log(error);
        res.status(500).json({ error: "Internal Server Error" });
      }
    });

    app.post("/orders", async (req, res) => {
      try {
        const order = req.body; // { email, items, totalAmount, date, paymentStatus }
        const result = await ordersCollection.insertOne(order);
        res.status(201).json({ success: true, orderId: result.insertedId });
      } catch (error) {
        console.log(error);
        res.status(500).json({ error: "Internal Server Error" });
      }
    });

    // Delete API
    app.delete("/delete-cart", async (req, res) => {
      try {
        const email = req.query.email; // get email from query
        if (!email) {
          return res.status(400).json({ error: "Email is required" });
        }

        const result = await cartAddedItem.deleteMany({ email }); // delete all matching

        if (result.deletedCount === 0) {
          return res
            .status(404)
            .json({ message: "No items found for this email" });
        }

        res.json({
          message: `Deleted ${result.deletedCount} item(s) from cart.`,
        });
      } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Internal Server Error" });
      }
    });

    app.delete("/my-cart/:toyId", async (req, res) => {
      try {
        const toyId = parseInt(req.params.toyId);
        const email = req.query.email;

        if (!email) {
          return res.status(400).send({ message: "Email is required" });
        }

        const query = { toyId: toyId, email: email };

        const result = await cartAddedItem.deleteOne(query);

        if (result.deletedCount === 0) {
          return res.status(404).send({ message: "No matching item found" });
        }

        res.send({ message: "Item removed successfully" });
      } catch (error) {
        console.error(error);
        res.status(500).send({ message: "Something went wrong" });
      }
    });

    // await client.db("admin").command({ ping: 1 });
    console.log(
      "Pinged your deployment. You successfully connected to MongoDB!"
    );
  } finally {
    // Ensures that the client will close when you finish/error
    // await client.close();
  }
}
run().catch(console.dir);

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});
