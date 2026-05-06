'use strict';
const { Item } = require('../models')

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    // ambil data item semua, untuk akses id nya buat FK item_id
    const items = await Item.findAll();
    // loop sebanyak 20 data
    let dummyData = [];
    for (let index = 1; index <= 20; index++) {
      // mengambil secara acak id dari data item
      const ItemId = items[Math.floor(Math.random()*items.length)];
      // Math.random : menghasilkan angka 0-1 (termasuk desimal), item.length : itung jumlah item. Contoh : hasil random 0.5, length items nya 3
      // 0.5 * 3 = 1.5 : kemudian di Math.floor diambil angka sblm koma = 1 jd item_id atau 0.9 * 3 = 2.7 jd item_d nya 2 atau 1 * 3 = 3 jd item_id nya 3
      let data = {
        item_id: ItemId.id, // itemId isinya full data item yg indexnya antara 0-2 hasil dari random, itemId berisi mulai dari nama, image, stock, id. yang dipake bagian idnyajadi (.id)
        name: `Peminjaman Ke-${index}`,
        total_item: 1,
        date: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
      }
      dummyData.push(data); // simpan data ke array
      // array di insert 
      await queryInterface.bulkInsert('Loans', dummyData);
    }
  },

  async down (queryInterface, Sequelize) {
    // kosongkan data
    await queryInterface.bulkDelete('Loans', dummyData);
  }
};
