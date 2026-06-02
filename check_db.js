const { sequelize } = require('./models');

async function checkSchema() {
  try {
    await sequelize.authenticate();
    console.log('Database connected!');
    
    const [tables] = await sequelize.query("SHOW TABLES;");
    const dbName = sequelize.config.database;
    const keyName = `Tables_in_${dbName}`;
    
    for (let tableRow of tables) {
      const tableName = tableRow[keyName];
      console.log(`\nTable: ${tableName}`);
      const [columns] = await sequelize.query(`DESCRIBE \`${tableName}\`;`);
      console.log(columns.map(c => `${c.Field}: ${c.Type} (${c.Null === 'YES' ? 'Null' : 'NotNull'})`).join(', '));
    }
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await sequelize.close();
  }
}

checkSchema();
