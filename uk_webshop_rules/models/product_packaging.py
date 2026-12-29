from odoo import api, fields, models


class ProductPackaging(models.Model):
    _inherit = 'product.packaging'

    pallet_room = fields.Float(
        string='Pallet Room',
        digits=(16, 6),
        compute='_compute_pallet_room',
    )

    @api.depends(
        'qty',
        'package_type_id.is_pallet',
        'product_id.packaging_ids.qty',
        'product_id.packaging_ids.package_type_id.is_pallet',
    )
    def _compute_pallet_room(self):
        for pkg in self:
            pallet_pkg = pkg.product_id.packaging_ids.filtered(
                lambda p: p.qty > 0 and p.package_type_id.is_pallet
            )[:1]
            if pallet_pkg and pkg.qty:
                pkg.pallet_room = round(pkg.qty / pallet_pkg.qty, 6)
            else:
                pkg.pallet_room = 0.0
