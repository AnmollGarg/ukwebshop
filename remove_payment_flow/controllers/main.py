from odoo import _, http
from odoo.http import request
from odoo.addons.website_sale.controllers.main import WebsiteSale


class WebsiteSaleNoPayment(WebsiteSale):

    @http.route(['/shop/payment'], type='http', auth="public", website=True, sitemap=False)
    def shop_payment(self, **post):
        order = request.website.sale_get_order()
        # Check if cart is ready before proceeding to payment
        if not order or not order.order_line:
            return request.redirect('/shop/cart')
        if order.currency_id.compare_amounts(order.amount_total, 0.0) <= 0:
            order.shop_warning = _('Order total must be greater than 0 to complete your order.')
            return request.redirect('/shop/cart')

        # Confirm the order directly without payment transactions
        if order.state in ('draft', 'sent'):
            order.sudo().action_confirm()

        # Store the confirmed order ID in session for the confirmation page
        request.session['sale_last_order_id'] = order.id
        request.website.sale_reset()

        return request.redirect('/shop/confirmation')
