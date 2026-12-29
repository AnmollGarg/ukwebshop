from odoo import api, fields, models


class SaleOrderLine(models.Model):
    _inherit = 'sale.order.line'

    pallet_room = fields.Float(
        string='Pallet Room',
        digits=(16, 6),
        compute='_compute_pallet_room',
    )

    @api.depends(
        'product_uom_qty',
        'product_id.packaging_ids.qty',
        'product_id.packaging_ids.package_type_id.is_pallet',
    )
    def _compute_pallet_room(self):
        for line in self:
            if not line.product_id or line.product_uom_qty <= 0:
                line.pallet_room = 0.0
                continue
            pallet_pkg = line.product_id.packaging_ids.filtered(
                lambda p: p.qty > 0 and p.package_type_id.is_pallet
            )[:1]
            if pallet_pkg:
                line.pallet_room = round(line.product_uom_qty / pallet_pkg.qty, 6)
            else:
                line.pallet_room = 0.0
