import PDFDocument from 'pdfkit'
import { OrderItem } from '../models/order'

interface ReceiptData {
  customerEmail: string
  items: OrderItem[]
  total: number
  tax: number
  tip: number
  date: string
  currency?: string
}

export const generateReceiptPDF = (data: ReceiptData): Promise<Buffer> => {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50 })
    const chunks: Buffer[] = []

    doc.on('data', chunk => chunks.push(chunk))
    doc.on('end', () => resolve(Buffer.concat(chunks)))
    doc.on('error', reject)

    const currency = data.currency?.toUpperCase() ?? 'USD'

    // Header
    doc.fontSize(24).font('Helvetica-Bold').text('Receipt', { align: 'center' })
    doc.moveDown()

    // Order info
    doc.fontSize(12).font('Helvetica')
    doc.text(`Date: ${data.date}`)
    doc.text(`Email: ${data.customerEmail}`)
    doc.moveDown()

    // Divider
    doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke()
    doc.moveDown()

    // Items header
    doc.font('Helvetica-Bold')
    doc.text('Item', 50, doc.y, { width: 250, continued: false })
    doc.moveUp()
    doc.text('Qty', 300, doc.y, { width: 100 })
    doc.moveUp()
    doc.text('Price', 400, doc.y, { width: 100, align: 'right' })
    doc.moveDown()

    // Items
    doc.font('Helvetica')
    for (const item of data.items) {
      const price = (item.basePrice).toFixed(2)
      const y = doc.y
      doc.text(item.name, 50, y, { width: 250 })
      doc.moveUp()
      doc.text(String(item.quantity), 300, y, { width: 100 })
      doc.moveUp()
      doc.text(`${currency} ${price}`, 400, y, { width: 100, align: 'right' })
      doc.moveDown(0.5)
      // Options

      console.log(item.options)
      if (item.options && item.options.length > 0) {
        doc.font('Helvetica').fontSize(10)
        for (const option of item.options) {
          const optY = doc.y
          doc.fillColor('#666666')
          doc.text(`  + ${option.name}`, 60, optY, { width: 240 })
          if (option.priceChange !== 0) {
            doc.moveUp()
            doc.text(
              `${option.priceChange > 0 ? '+' : ''}${currency} ${option.priceChange.toFixed(2)}`,
              400, optY, { width: 100, align: 'right' }
            )
          }
          doc.moveDown(0.3)
        }
        doc.fillColor('#000000').fontSize(12)
        doc.moveDown(0.2)
      }
    }

    // Divider
    doc.moveDown()
    doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke()
    doc.moveDown()

    // Subtotal, tax, tip, total breakdown
    const subtotal = data.total
    const tax = (data.tax).toFixed(2)
    const tip = (data.tip).toFixed(2)
    const total = (subtotal + data.tax + data.tip).toFixed(2)

    const labelX = 300
    const valueX = 400
    const valueWidth = 100

    doc.fontSize(12).font('Helvetica')

    doc.text('Subtotal:', labelX, doc.y, { width: 100 })
    doc.moveUp()
    doc.text(`${currency} ${subtotal.toFixed(2)}`, valueX, doc.y, { width: valueWidth, align: 'right' })

    doc.text('Tax:', labelX, doc.y, { width: 100 })
    doc.moveUp()
    doc.text(`${currency} ${tax}`, valueX, doc.y, { width: valueWidth, align: 'right' })

    doc.text('Tip:', labelX, doc.y, { width: 100 })
    doc.moveUp()
    doc.text(`${currency} ${tip}`, valueX, doc.y, { width: valueWidth, align: 'right' })

    doc.moveDown(0.5)
    doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke()
    doc.moveDown(0.5)

    doc.font('Helvetica-Bold').fontSize(14)
    doc.text('Total:', labelX, doc.y, { width: 100 })
    doc.moveUp()
    doc.text(`${currency} ${total}`, valueX, doc.y, { width: valueWidth, align: 'right' })

    doc.end()
  })
}