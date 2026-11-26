import dotenv from 'dotenv';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import User from './models/User.js';
import Product from './models/Product.js';
import StockLog from './models/StockLog.js';

dotenv.config();

const seedDatabase = async () => {
  try {
    await connectDB();

    console.log('Clearing existing Users, Products, and StockLogs...');
    await Promise.all([
      StockLog.deleteMany({}),
      Product.deleteMany({}),
      User.deleteMany({}),
    ]);

    console.log('Creating Admin and Staff users...');
    const adminUser = await User.create({
      name: 'Alex Morgan',
      email: 'admin@stockpulse.io',
      password: 'Password123!',
      role: 'admin',
    });

    const staffUser = await User.create({
      name: 'Jordan Lee',
      email: 'staff@stockpulse.io',
      password: 'Password123!',
      role: 'staff',
    });

    console.log('Creating 8 sample inventory products...');
    const sampleProducts = [
      {
        name: 'MacBook Pro 14" M4',
        sku: 'ELEC-MBP14-01',
        category: 'Electronics',
        quantity: 18,
        price: 1999.0,
        lowStockThreshold: 5,
        createdBy: adminUser._id,
      },
      {
        name: 'Dell UltraSharp 27" 4K Monitor',
        sku: 'ELEC-MON27-02',
        category: 'Electronics',
        quantity: 4,
        price: 549.99,
        lowStockThreshold: 5,
        createdBy: adminUser._id,
      },
      {
        name: 'Keychron Q1 Pro Mechanical Keyboard',
        sku: 'PERI-KBD-03',
        category: 'Peripherals',
        quantity: 27,
        price: 189.0,
        lowStockThreshold: 8,
        createdBy: staffUser._id,
      },
      {
        name: 'Logitech MX Master 3S Mouse',
        sku: 'PERI-MOU-04',
        category: 'Peripherals',
        quantity: 3,
        price: 99.99,
        lowStockThreshold: 6,
        createdBy: staffUser._id,
      },
      {
        name: 'Herman Miller Aeron Ergonomic Chair',
        sku: 'FURN-CHR-05',
        category: 'Furniture',
        quantity: 7,
        price: 1295.0,
        lowStockThreshold: 3,
        createdBy: adminUser._id,
      },
      {
        name: 'Standing Desk Dual-Motor Frame',
        sku: 'FURN-DSK-06',
        category: 'Furniture',
        quantity: 2,
        price: 479.0,
        lowStockThreshold: 4,
        createdBy: adminUser._id,
      },
      {
        name: 'Ubiquiti UniFi 6 Pro Access Point',
        sku: 'NETW-UAP6-07',
        category: 'Networking',
        quantity: 14,
        price: 159.0,
        lowStockThreshold: 5,
        createdBy: staffUser._id,
      },
      {
        name: 'CAT6A Shielded Ethernet Patch Cable (10-Pack)',
        sku: 'NETW-CAT6-08',
        category: 'Networking',
        quantity: 0,
        price: 34.5,
        lowStockThreshold: 10,
        createdBy: staffUser._id,
      },
    ];

    const createdProducts = await Product.insertMany(sampleProducts);

    console.log('Creating initial stock movement logs...');
    const now = Date.now();
    const sampleLogs = [
      {
        product: createdProducts[0]._id,
        user: adminUser._id,
        type: 'IN',
        quantityChanged: 20,
        note: 'Initial warehouse shipment received',
        timestamp: new Date(now - 1000 * 60 * 60 * 48),
      },
      {
        product: createdProducts[0]._id,
        user: staffUser._id,
        type: 'OUT',
        quantityChanged: 2,
        note: 'Assigned to engineering new hires',
        timestamp: new Date(now - 1000 * 60 * 60 * 30),
      },
      {
        product: createdProducts[1]._id,
        user: staffUser._id,
        type: 'OUT',
        quantityChanged: 6,
        note: 'Fulfilled workstation upgrade request',
        timestamp: new Date(now - 1000 * 60 * 60 * 20),
      },
      {
        product: createdProducts[2]._id,
        user: adminUser._id,
        type: 'IN',
        quantityChanged: 30,
        note: 'Quarterly peripheral restock',
        timestamp: new Date(now - 1000 * 60 * 60 * 14),
      },
      {
        product: createdProducts[3]._id,
        user: staffUser._id,
        type: 'OUT',
        quantityChanged: 5,
        note: 'Dispatched to remote branch office',
        timestamp: new Date(now - 1000 * 60 * 60 * 6),
      },
      {
        product: createdProducts[5]._id,
        user: adminUser._id,
        type: 'OUT',
        quantityChanged: 3,
        note: 'Studio floor expansion setup',
        timestamp: new Date(now - 1000 * 60 * 90),
      },
      {
        product: createdProducts[7]._id,
        user: staffUser._id,
        type: 'OUT',
        quantityChanged: 10,
        note: 'Server rack recabling project',
        timestamp: new Date(now - 1000 * 60 * 25),
      },
    ];

    await StockLog.insertMany(sampleLogs);

    console.log('\nSeed completed successfully!');
    console.log('-------------------------------------------');
    console.log('Admin Login : admin@stockpulse.io / Password123!');
    console.log('Staff Login : staff@stockpulse.io / Password123!');
    console.log(`Products    : ${createdProducts.length} inserted`);
    console.log(`Stock Logs  : ${sampleLogs.length} inserted`);
    console.log('-------------------------------------------\n');
  } catch (error) {
    console.error('Seed failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

seedDatabase();
