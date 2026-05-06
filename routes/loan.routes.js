const express = require('express')
const router = express.Router()

const upload = require("../middlewares/upload")
const loanController = require('../controllers/loan.controller')
const returnController = require('../controllers/return.controller')

// karena post dan put/patch sudah terikat dengan middleware upload. jd tdk ada gambar upload lg di post ditambahkan tp kosong : none()
router.post('/', upload.none(), loanController.createLoan)
router.get('/', loanController.getLoans)
// /loans/:id/return : dari detail peminjaman terkait, lakukan return
router.post('/:id/return', upload.none(), returnController.createReturn);

module.exports = router