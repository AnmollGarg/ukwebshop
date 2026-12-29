from odoo import api, fields, models


class SaleOrder(models.Model):
    _inherit = 'sale.order'

    total_pallet_room = fields.Float(
        string="Total Pallet Room",
        compute="_compute_total_pallet_room",
        digits=(16, 4),
    )

    @api.depends('order_line.pallet_room')
    def _compute_total_pallet_room(self):
        for order in self:
            order.total_pallet_room = round(sum(order.order_line.mapped('pallet_room')), 6)


    
    def _cart_update(self, product_id, line_id=None, add_qty=0, set_qty=0, **kwargs):
        if add_qty and not set_qty and product_id:
            product = self.env['product.product'].sudo().browse(int(product_id)).exists()
            if product:
                default_pack = product.packaging_ids.filtered(
                    lambda p: p.sales and p.qty >= 1 and not p.package_type_id.is_pallet
                ).sorted(key=lambda p: (p.sequence, p.qty, p.id))[:1]
                if default_pack and float(add_qty) < default_pack.qty:
                    add_qty = default_pack.qty

        res = super()._cart_update(
            product_id=product_id,
            line_id=line_id,
            add_qty=add_qty,
            set_qty=set_qty,
            **kwargs,
        )

        if res.get('line_id'):
            line = self.env['sale.order.line'].browse(res['line_id']).exists()
            if line and line.product_uom_qty > 0:
                sales_pkgs = line.product_id.packaging_ids.filtered(
                    lambda p: p.sales and p.qty >= 1
                ).sorted(key=lambda p: p.qty, reverse=True)
                matched_pkg = sales_pkgs.filtered(
                    lambda p: abs(round(line.product_uom_qty / p.qty) * p.qty - line.product_uom_qty) < 1e-4
                )[:1]
                line.product_packaging_id = matched_pkg.id if matched_pkg else False

        return res
