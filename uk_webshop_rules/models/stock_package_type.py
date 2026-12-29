from odoo import fields, models


class StockPackageType(models.Model):
    _inherit = 'stock.package.type'

    is_pallet = fields.Boolean(string='Is Pallet', default=False)