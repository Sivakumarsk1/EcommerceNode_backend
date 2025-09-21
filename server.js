require("dotenv").config();
const express = require("express");
const mysql = require("mysql2");
const bcrypt = require("bcryptjs");
const cors = require("cors");
const nodemailer = require("nodemailer");
const multer = require('multer');
const fs = require('fs');


const app = express();
app.use(express.json());
app.use(cors());

// **MySQL Connection**
const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "",
  database: "authdb",
});

db.connect(err => {
  if (err) {
    console.error("MySQL Connection Error:", err);
    return;
  }
  console.log("MySQL Connected...");
});

// **Login API (No JWT)**
app.post("/login", async (req, res) => {
  const { email, password } = req.body;

  db.query("SELECT * FROM users1 WHERE email = ?", [email], async (err, result) => {
    if (err) {
      console.error("Database Error:", err);
      return res.status(500).json({ message: "Database error" });
    }

    if (result.length === 0) {
      console.warn("Login Failed: User Not Found");
      return res.status(400).json({ message: "Invalid credentials" });
    }

    const user = result[0];


    try {
      const isMatch = await bcrypt.compare(password, user.password);

      if (!isMatch) {
        console.warn("Login Failed: Incorrect Password");
        return res.status(400).json({ message: "Invalid credentials" });
      }

      res.json({
        message: "Login successful",
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          mobile: user.mobile,
        },
      });

    } catch (compareError) {
      console.error("Password Hash Compare Error:", compareError);
      res.status(500).json({ message: "Error processing login" });
    }
  });
});

// Nodemailer Setup
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
      user: "sivakumarb3928@gmail.com", // Replace with your email
      pass: "sqwy eleh iunc cjsu"  // Replace with your email app password
  }
});

// Function to send email
const sendEmail = async (toEmail, name) => {
  const mailOptions = {
      from: '"Your App" <sivakumarb3928@gmail.com>',
      to: toEmail,
      subject: "Welcome to Our App!",
      text: `Hi ${name},\n\nYour account has been successfully created!`
  };

  try {
      let info = await transporter.sendMail(mailOptions);
      console.log("Email sent:", info.response);
      return true;
  } catch (error) {
      console.error("Email Error:", error);
      return false;
  }
};

// Signup API
app.post("/signup", async (req, res) => {
  const { name, email, password, mobile } = req.body;

  db.query("SELECT * FROM users1 WHERE email = ?", [email], async (err, result) => {
      if (err) {
          console.error("Database Error:", err);
          return res.status(500).json({ message: "Database error" });
      }

      if (result.length > 0) {
          return res.status(400).json({ message: "User already exists" });
      }

      try {
          const hashedPassword = await bcrypt.hash(password, 10);

          db.query(
              "INSERT INTO users1 (name, email, password, mobile) VALUES (?, ?, ?, ?)",
              [name, email, hashedPassword, mobile],
              async (err, result) => {
                  if (err) {
                      console.error("Database Error:", err);
                      return res.status(500).json({ message: "Error saving user" });
                  }

                  const emailSent = await sendEmail(email, name);

                  res.status(201).json({
                      message: emailSent
                          ? "Signup successful, email sent!"
                          : "Signup successful, but email failed to send.",
                  });
              }
          );
      } catch (hashError) {
          console.error("Hashing Error:", hashError);
          res.status(500).json({ message: "Error processing password" });
      }
  });
});


app.post("/forgot-password", async (req, res) => {
    try {

        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ message: "All fields are required" });
        }

        db.query("SELECT * FROM users1 WHERE email = ?", [email], async (err, result) => {
            if (err) {
                console.error(" Database error:", err);
                return res.status(500).json({ message: "Database error" });
            }

            if (result.length === 0) {
                return res.status(404).json({ message: "Email not registered" });
            }

            const hashedPassword = await bcrypt.hash(password, 10);
            db.query("UPDATE users1 SET password = ? WHERE email = ?", [hashedPassword, email], (updateErr, updateResult) => {
                if (updateErr) {
                    console.error(" Update error:", updateErr);
                    return res.status(500).json({ message: "Failed to reset password" });
                }
                console.log("Password reset successful for:", email);
                res.status(200).json({ message: "Password reset successful" });
            });
        });

    } catch (error) {
        console.error(" Server error:", error);
        res.status(500).json({ message: "Server error" });
    }
});
app.post('/saveaddress', (req, res) => {

    const { fname, pho_num, pincode, city, state, country, houseno, roadname, shop } = req.body;

    const sql = `INSERT INTO sustainableaddress (fname, pho_num, pincode, city, state, country, houseno, roadname, shop) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`;

    db.query(sql, [fname, pho_num, pincode, city, state, country, houseno, roadname, shop], (err, result) => {
        if (err) {
            console.error('MySQL Error:', err);
            res.status(500).json({ message: 'Failed to save address' });
        } else {
            res.status(200).json({ message: 'Address saved successfully' });
        }
    });
});

app.get("/getaddresses", (req, res) => {
    const query = "SELECT * FROM sustainableaddress WHERE email = ?";
    db.query(query, [email], (err, results) => {
        if (err) {
            console.error("Database error: ", err);
            return res.status(500).json({ message: "Failed to retrieve addresses" });
        }
        res.status(200).json(results);
    });
});


app.get('/saveaddress/getaddressdetails', (req, res) => {
    const sql = 'SELECT * FROM sustainableaddress';

    db.query(sql, (err, results) => {
        if (err) {
            console.error('Error fetching addresses:', err);
            res.status(500).json({ message: 'Failed to fetch addresses' });
        } else {
            res.status(200).json(results);
        }
    });
});

app.delete('/saveaddress/deleteaddress/:id', (req, res) => {
    const { id } = req.params;
    const sql = 'DELETE FROM sustainableaddress WHERE id = ?';

    db.query(sql, [id], (err, result) => {
        if (err) {
            console.error('Error deleting address:', err);
            res.status(500).json({ message: 'Failed to delete address' });
        } else {
            res.status(200).json({ message: 'Address deleted successfully' });
        }
    });
});

app.put('/saveaddress/updateaddress/:id', (req, res) => {
    const { id } = req.params;
    const { fname, pho_num, pincode, city, state, country, houseno, roadname, shop } = req.body;

    const sql = `UPDATE sustainableaddress SET 
                 fname = ?, pho_num = ?, pincode = ?, city = ?, state = ?, 
                 country = ?, houseno = ?, roadname = ?, shop = ? 
                 WHERE id = ?`;

    db.query(sql, [fname, pho_num, pincode, city, state, country, houseno, roadname, shop, id], (err, result) => {
        if (err) {
            console.error('Error updating address:', err);
            res.status(500).json({ message: 'Failed to update address' });
        } else {
            res.status(200).json({ message: 'Address updated successfully' });
        }
    });
});

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const dir = './uploads';
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
        cb(null, dir);
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + '-' + file.originalname);
    }
});

const upload = multer({ storage: storage });

app.post('/saveecommerceapp', upload.single('image'), (req, res) => {


    if (!req.file) {
        return res.status(400).json({ message: "No image uploaded!" });
    }

    const { title, category, description, review, seller, specifications, price, discount_price } = req.body;
    const imageUrl = `uploads/${req.file.sivakumar}`;

    const query = `
        INSERT INTO sustainableproducts (title, category, description, review, seller, specifications, price, discount_price, image_url)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    db.query(query, [title, category, description, review, seller, specifications, price, discount_price, imageUrl], (err, result) => {
        if (err) {
            console.error('Database Error:', err);
            return res.status(500).json({ message: 'Error saving product', error: err });
        }

        const productId = result.insertId;

        const selectQuery = `SELECT * FROM sustainableproducts WHERE id = ?`;
        db.query(selectQuery, [productId], (err, savedProduct) => {
            if (err) {
                console.error('Database Fetch Error:', err);
                return res.status(500).json({ message: 'Error fetching saved product', error: err });
            }

            res.status(200).json({ 
                message: 'Product saved successfully', 
                product: savedProduct[0]
            });
        });
    });
});

// **Start Server**
const PORT= process.env.PORT || 5004;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
