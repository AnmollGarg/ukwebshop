{
    'name': 'UK Webshop Rules',
    'author': 'Anmol Garg',
    'summary': 'Business rules and customizations for UK Webshop',
    'version': '18.0.1.0.0',
    'category': 'Website',
    'license': 'LGPL-3',
    'depends': ['website_sale', 'stock'],
    'data': [
        'data/package_type_data.xml',
        'data/mail_template_data.xml',
        'data/mail_template_distrifill.xml',
        'data/mail_template_confirmation.xml',
        'views/product_packaging_views.xml',
        'views/res_config_settings_views.xml',
        'views/templates.xml',
    ],
    'assets': {
        'web.assets_frontend': [
            'uk_webshop_rules/static/src/js/pack_step.js',
            'uk_webshop_rules/static/src/scss/shop_list.scss',
        ],
    },
    'installable': True,
    'application': False,
}
