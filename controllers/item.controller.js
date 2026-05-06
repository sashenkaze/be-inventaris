const Validator = require("fastest-validator");
const v = new Validator();
const { Item } = require('../models')
const { response } = require('../helpers/response.formatter')
const { Op } = require("sequelize");
const fs = require('fs'); // file system, melakukan sesuatu yg berhubungan dengan lokasi file
const path = require('path');

module.exports = {
    createItem: async (req, res) => {
        try {
            // ambil inputan (payload) : req.body
            const { name, stock } = req.body;
            
            // validasi
            const schema = {
                name: { type: "string", min: 3 },
                stock: { type: "number", positive: true, integer: true }
            }
            // menyiapkan data yg akan divalidasi
            const data = {
                name: name, // fieldDatabase : namaDariReq
                stock: Number(stock) // karena req.body json berupa string, jd stock diubah ke tipe data number pakai Number
            }
            const validate = v.validate(data, schema);
            if (validate.length > 0) {
                // jika hasil validate ada error...
                return res.status(400).json(response(400, "Validasi Error", validate));
            }
            // cek jika image tidak diupload (req.file : mengambil input file)
            if (!req.file) {
                return res.status(400).json(response(400, "Validasi Error", "Image not found"));
            }

            // proses menyimpan data melalui ORM sequelize
            const item = await Item.create({
                name: data.name, // ambil dari project data yg divalidasi sebelumnya
                stock: data.stock,
                image: req.file.filename // ambil filename hasil dari middleware multer
            });
            return res.status(201).json(response(201, 'created', item));
        } catch (error) {
            // penanganan error kode di try
            // res : parameter func func untuk untuk memberikan response (hasil)
            // response : method dari helpers formatter untuk format hasil outputnya, output dalam bentuk json
            return res.status(500).json(response(500, "Server Error", error.message));
        }
    },
    getItem: async (req, res) => {
        try {
            // req.query : ambil params di postman/ambil data acuan untuk search/sort
            // sortBy : ngurutin berdasarkan field apa
            // order : ASC/DESC, opsi pengurutan
            const { name, sortBy, order, page, limit } = req.query;

            const offset = (Number(page)-1) * Number(limit);

            const { count, rows } = await Item.findAndCountAll({
                // cari berdasarkan field name di db dari name req.query
                where: name ? {
                    name: {
                        [Op.like]: `%${name}%` // mencari yg mirip
                    } 
                } : {}, // cari berdasarkan field name di db dari name req.query
                // kl di params postman ada sortBy dan order, jalanin pengurutan, kl gk ada pake default, misal sortBy 'stock' order 'DESC'
                order: sortBy && order ? [
                    [sortBy, order] 
                ] : [],
                offset: Number(offset),
                limit: Number(limit),
            });

            const formatPagination = {
                data: rows, // data yg dimunculkan
                limit: limit,
                rows: (Number(offset)+1) + "-" + (Number(offset)+rows.length),  
                total: count, // jumlah data keseluruhan
                page: page, // sedang di halaman ke berapa
            }
            return res.status(200).json(response(200, "success", formatPagination));
        } catch (error) {
            return res.status(500).json(response(500, 'Server Error', error.message));
        }
    },
    showItem: async (req, res) => {
        try {
            // req.params : ambil path dinamis, /items/2. ambil angka 2 (id)
            const { id } = req.params;
            // fingByPk : mencari berdasarkan primary key (id)
            const item = await Item.findByPk(id);
            // jika data yg dicari tidak ada di db (artinya angka id nya salah)
            if (!item) {
                return res.status(400).json(response(400, "Data [id] not found"));
            }
            return res.status(200).json(response(200, "success", item));
        } catch(error) {
            return res.status(500).json(response(500, "Server Error", error.message));
        }
    },
    updateItem: async (req, res) => {
        try {
            const { id } = req.params;  
            const { name, stock } = req.body;

            const schema = {
                name: { type: "string", min: 3 },
                stock: { type: "number", positive: true, integer: true }
            }
            const data = {
                name: name, 
                stock: Number(stock) 
            }
            const validate = v.validate(data, schema);
            if (validate.length > 0) {
                return res.status(400).json(response(400, "Validasi Error", validate));
            }
            
            const item = await Item.findByPk(id);
            if (!item) {
                return res.status(400).json(response(400, 'Validasi Error', "Data not found"));
            }

            // kalau ada file baru, file lama dihapus
            if (req.file) {
                // karena image udh diganti jadi link di getter model, jd ambil yg aslinya pake getDataValue
                const imageName = item.getDataValue('image');
                // cari img di folder uploads
                const filePath = path.join(__dirname, '../uploads', imageName);
                // cek jika file ada di folder tersebut
                if (fs.existsSync(filePath)) {
                    // hapus file
                    fs.unlinkSync(filePath);
                }
            }

            // hasil dari update proses hanya true/false bukan data terbaru
            const updateProcess = await Item.update({
                name: data.name,
                stock: data.stock,
                // jika ada file baru, ambl filename baru, jika gaada ambil data asli tanpa link (nama gambar sblmnya)
                image: (req.file ? req.file.filename : item.getDataValue('image'))
            }, {
                where: {id: id}
            });
            // ambil data baru yg udh diupdate
            const newItem = await Item.findByPk(id); // untuk dimunculkan
            return res.status(200).json(response(200, 'success', newItem));
        } catch (error) {
            return res.status(500).json(response(500, "Server Error", error.message));
        }
    },
    deleteItem: async (req, res) => {
        try {
            const { id } = req.params;

            // ambil data item untuk diambil gambarnya dan dihapus
            const item = await Item.findByPk(id);
            const imageName = item.getDataValue('image');
            const filePath = path.join(__dirname, '../uploads', imageName);
            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
            }
            // delete data di db
            const deleteProcess = await Item.destroy({
                where: {id: id}
            });
            return res.status(200).json(response(200, "deleted"));
        } catch (error) {
            return res.status(500).json(response(500, "Server Error", error.message));
        }
    }
}