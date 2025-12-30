const db = require('./db');

async function testConnection() {
    try {
        console.log('Attempting to connect to database...');
        const [rows] = await db.query('SELECT 1 as val');
        console.log('SUCCESS: Connection working! Value:', rows[0].val);
        process.exit(0);
    } catch (err) {
        console.error('ERROR: Connection failed!');
        console.error('Code:', err.code);
        console.error('Message:', err.message);
        process.exit(1);
    }
}

testConnection();
