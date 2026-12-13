//==============part3===================//

const express = require("express");
const mysql = require("mysql2/promise");

const app = express();
app.use(express.json());

const PORT = 3000;

let pool;

//=============p1(create table & connection)===//
const startServer = async () => {
  try {
    const connection = await mysql.createConnection({
      host: "localhost",
      user: "root",
      password: "",
      port: 3306,
    });

    await connection.query("CREATE DATABASE IF NOT EXISTS store_management");

    await connection.end();
    pool = mysql.createPool({
      host: "localhost",
      user: "root",
      password: "",
      database: "store_management",
      port: 3306,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
    });


    await pool.query(`
          CREATE TABLE IF NOT EXISTS Suppliers (
            SupplierID INT AUTO_INCREMENT PRIMARY KEY,
            SupplierName VARCHAR(255),
            ContactNumber VARCHAR(20)
          )
    `);
    await pool.query(`
          CREATE TABLE IF NOT EXISTS Products (
            ProductID INT AUTO_INCREMENT PRIMARY KEY,
            ProductName VARCHAR(255),
            Price DECIMAL(10,2),
            StockQuantity INT,
            SupplierID INT,
            FOREIGN KEY (SupplierID)
            REFERENCES Suppliers(SupplierID)
          )
        `);

    await pool.query(`
          CREATE TABLE IF NOT EXISTS Sales (
            SaleID INT AUTO_INCREMENT PRIMARY KEY,
            ProductID INT,
            QuantitySold INT,
            SaleDate DATE,
            FOREIGN KEY (ProductID)
            REFERENCES Products(ProductID)
          )
        `);

    console.log("Database Connected Successfully");
  } catch (error) {
    console.log("Database Error:", error.message);
    throw error;
  }
};

//===========p2 (Create Product)============/
app.post("/products", async (req, res) => {
  try {
    const { ProductName, Price, StockQuantity, SupplierID } = req.body;

    const [result] = await pool.query(
      `INSERT INTO Products
      (ProductName, Price, StockQuantity, SupplierID)
      VALUES (?, ?, ?, ?)`,
      [ProductName, Price, StockQuantity, SupplierID],
    );

    res.status(201).json({
      message: "Product created successfully",
      productId: result.insertId,
    });
  } catch (error) {
    res.status(500).json({
      message: "Error creating product",
      error: error.message,
    });
  }
});

//===========p3 (Create supplier)============/
app.post("/suppliers", async (req, res) => {
  try {
    const { SupplierName, ContactNumber } = req.body;

    const [result] = await pool.query(
      `INSERT INTO Suppliers (SupplierName, ContactNumber)
       VALUES (?, ?)`,
      [SupplierName, ContactNumber],
    );

    res.status(201).json({
      message: "Supplier created successfully",
      SupplierID: result.insertId,
    });
  } catch (error) {
    res.status(500).json({
      message: "Error creating supplier",
      error: error.message,
    });
  }
});

 //===========p4 (Create sales)============/
app.post("/sales", async (req, res) => {
  try {
    const { ProductID, QuantitySold, SaleDate } = req.body;

    const [result] = await pool.query(
      `INSERT INTO Sales (ProductID, QuantitySold, SaleDate)
       VALUES (?, ?, ?)`,
      [ProductID, QuantitySold, SaleDate],
    );

    res.status(201).json({
      message: "Sale recorded successfully",
      SaleID: result.insertId,
    });
  } catch (error) {
    res.status(500).json({
      message: "Error recording sale",
      error: error.message,
    });
  }
});

 //===========p5 (4 API)============/
 //===========p5.1(add-category)============/
 app.post("/products/add-category", async (req, res) => {
   try {
     await pool.query(`
      ALTER TABLE Products
      ADD COLUMN Category VARCHAR(100)
    `);

     res.status(200).json({
       message: "Category column added successfully",
     });
   } catch (error) {
     res.status(500).json({
       message: "Error adding Category",
       error: error.message,
     });
   }
 });
 //===========p5.2 (remove-category)============/
 app.delete("/products/remove-category", async (req, res) => {
   try {
     await pool.query(`
      ALTER TABLE Products
      DROP COLUMN Category
    `);

     res.status(200).json({
       message: "Category column removed successfully",
     });
   } catch (error) {
     res.status(500).json({
       message: "Error removing Category",
       error: error.message,
     });
   }
 });
 //===========p5.3 (Change ContactNumber)============/
 app.put("/suppliers/change-contact-number", async (req, res) => {
   try {
     await pool.query(`
      ALTER TABLE Suppliers
      MODIFY COLUMN ContactNumber VARCHAR(15)
    `);

     res.status(200).json({
       message: "ContactNumber changed to VARCHAR(15) successfully",
     });
   } catch (error) {
     res.status(500).json({
       message: "Error changing ContactNumber",
       error: error.message,
     });
   }
 });
 //===========p5.4 (Add a NOT NULL constraint to ProductName)============/
app.put("/products/require-name", async (req, res) => {
  try {
    await pool.query(`
      ALTER TABLE Products
      MODIFY COLUMN ProductName VARCHAR(255) NOT NULL
    `);

    res.status(200).json({
      message: "ProductName is now NOT NULL",
    });
  } catch (error) {
    res.status(500).json({
      message: "Error modifying ProductName",
      error: error.message,
    });
  }
});
 
  
//===========p6 (Insert Sample Data)============/

app.post("/insert-sample-data", async (req, res) => {
  try {
    //===========p6.a (Insert Supplier)====/
    const [supplierResult] = await pool.query(
      `INSERT INTO Suppliers (SupplierName, ContactNumber)
       VALUES (?, ?)`,
      ["FreshFoods", "01001234567"],
    );

    const supplierID = supplierResult.insertId;

    //===========p6.b (Insert Products)========/
    const products = [
      ["Milk", 15.0, 50, supplierID],
      ["Bread", 10.0, 30, supplierID],
      ["Eggs", 20.0, 40, supplierID],
    ];

    await pool.query(
      `INSERT INTO Products
       (ProductName, Price, StockQuantity, SupplierID)
       VALUES ?`,
      [products],
    );

    //===========p6.c (Insert Sale)======/
    const [milk] = await pool.query(
      `SELECT ProductID FROM Products
       WHERE ProductName = ? AND SupplierID = ?`,
      ["Milk", supplierID],
    );

    await pool.query(
      `INSERT INTO Sales (ProductID, QuantitySold, SaleDate)
       VALUES (?, ?, ?)`,
      [milk[0].ProductID, 2, "2025-05-20"],
    );

    res.status(201).json({
      message: "Sample data inserted successfully",
      SupplierID: supplierID,
      Products: ["Milk", "Bread", "Eggs"],
      Sale: {
        ProductID: milk[0].ProductID,
        QuantitySold: 2,
        SaleDate: "2025-05-20",
      },
    });
  } catch (error) {
    res.status(500).json({
      message: "Error inserting sample data",
      error: error.message,
    });
  }
});


//===========p7 (Update Bread Price)============/

app.put("/products/update-bread-price", async (req, res) => {
  try {
    const [result] = await pool.query(
      `UPDATE Products
       SET Price = ?
       WHERE ProductName = ?`,
      [25.00, "Bread"]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Bread product not found",
      });
    }

    res.status(200).json({
      message: "Bread price updated successfully",
      newPrice: 25.00,
    });

  } catch (error) {
    res.status(500).json({
      message: "Error updating Bread price",
      error: error.message,
    });
  }
});

//===========p8 (Delete Eggs)============/

app.delete("/products/delete-eggs", async (req, res) => {
  try {
    const [result] = await pool.query(
      `DELETE FROM Products
       WHERE ProductName = ?`,
      ["Eggs"]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Eggs product not found",
      });
    }

    res.status(200).json({
      message: "Eggs deleted successfully",
    });

  } catch (error) {
    res.status(500).json({
      message: "Error deleting Eggs",
      error: error.message,
    });
  }
});

//===========p9 (Total Quantity)============/

app.get("/reports/total-sales", async (req, res) => {
  try {
    const [report] = await pool.query(`
      SELECT
        Products.ProductID,
        Products.ProductName,
        SUM(Sales.QuantitySold) AS TotalQuantitySold
      FROM Products
      INNER JOIN Sales
      ON Products.ProductID = Sales.ProductID
      GROUP BY Products.ProductID, Products.ProductName
    `);

    res.status(200).json({
      message: "Total sales report retrieved successfully",
      report,
    });

  } catch (error) {
    res.status(500).json({
      message: "Error retrieving sales report",
      error: error.message,
    });
  }
});

//===========p10 (Highest Product )============/

app.get("/reports/highest-stock", async (req, res) => {
  try {
    const [products] = await pool.query(`
      SELECT *
      FROM Products
      ORDER BY StockQuantity DESC
      LIMIT 1
    `);

    if (products.length === 0) {
      return res.status(404).json({
        message: "No products found",
      });
    }

    res.status(200).json({
      message: "Highest stock product retrieved successfully",
      product: products[0],
    });

  } catch (error) {
    res.status(500).json({
      message: "Error retrieving highest stock product",
      error: error.message,
    });
  }
});

//===========p11 (Suppliers Start With F)============/

app.get("/reports/suppliers-start-with-f", async (req, res) => {
  try {
    const [suppliers] = await pool.query(`
      SELECT *
      FROM Suppliers
      WHERE SupplierName LIKE 'F%'
    `);

    res.status(200).json({
      message: "Suppliers retrieved successfully",
      suppliers,
    });

  } catch (error) {
    res.status(500).json({
      message: "Error retrieving suppliers",
      error: error.message,
    });
  }
});

//===========p12 (Products Never Sold)============/

app.get("/reports/products-never-sold", async (req, res) => {
  try {
    const [products] = await pool.query(`
      SELECT Products.*
      FROM Products
      LEFT JOIN Sales
      ON Products.ProductID = Sales.ProductID
      WHERE Sales.SaleID IS NULL
    `);

    res.status(200).json({
      message: "Products never sold retrieved successfully",
      products,
    });

  } catch (error) {
    res.status(500).json({
      message: "Error retrieving products",
      error: error.message,
    });
  }
});

//===========p13 (Sales With Product Name)============/

app.get("/reports/all-sales", async (req, res) => {
  try {
    const [sales] = await pool.query(`
      SELECT
        Products.ProductName,
        Sales.QuantitySold,
        Sales.SaleDate
      FROM Sales
      INNER JOIN Products
      ON Sales.ProductID = Products.ProductID
    `);

    res.status(200).json({
      message: "Sales report retrieved successfully",
      sales,
    });

  } catch (error) {
    res.status(500).json({
      message: "Error retrieving sales report",
      error: error.message,
    });
  }
});


app.all("{/*dummy}", (req, res) => {
  res.status(404).json({
    message: "Route Not Found",
  });
});

startServer()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch(() => {
    console.log("Server could not start");
  });



//===========p14 (write code in xxampp(SQL))============/
// GRANT SELECT, INSERT, UPDATE
// ON store_management.*
// TO 'store_manager'@'localhost';

//===========p15 (write code in xxampp(SQL))============/
// REVOKE UPDATE
// ON store_management.*
// FROM 'store_manager'@'localhost';

//===========p16 (write code in xxampp(SQL))============/
// GRANT DELETE
// ON store_management.Sales
// TO 'store_manager'@'localhost';