from odoo import models


class Website(models.Model):
    _inherit = 'website'

    def _get_checkout_step_list(self):
        steps = super()._get_checkout_step_list()
        return [step for step in steps if 'website_sale.payment' not in step[0]]
