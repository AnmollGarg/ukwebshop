from odoo import fields, models
from odoo.tools import is_html_empty


class Website(models.Model):
    _inherit = 'website'

    show_checkout_warning = fields.Boolean(
        string='Show Check Out Warning',
    )
    checkout_warning = fields.Html(
        string='Check Out Warning',
        translate=True,
    )

    def _has_checkout_warning(self):
        self.ensure_one()
        return self.show_checkout_warning and not is_html_empty(self.checkout_warning)
