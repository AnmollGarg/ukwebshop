from odoo import fields, models


class ResConfigSettings(models.TransientModel):
    _inherit = 'res.config.settings'

    show_checkout_warning = fields.Boolean(
        string='Show Check Out Warning',
        related='website_id.show_checkout_warning',
        readonly=False,
    )
    checkout_warning = fields.Html(
        string='Check Out Warning',
        related='website_id.checkout_warning',
        readonly=False,
    )
