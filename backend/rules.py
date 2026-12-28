def assess(key,p):
    passed,missing,fail=[],[],[]
    def check(value,expected,label):
        (missing if not value else passed if value==expected else fail).append(label)
    lower={'k':15,'e':16,'p':60}[key]
    upper={'k':int(p.relax or 33),'e':59,'p':None}[key]
    if p.age is None:
        missing.append('पूरी उम्र')
    elif p.age<lower or (upper is not None and p.age>upper):
        fail.append(f'आयु सीमा {lower}–{upper} वर्ष' if upper else 'कम से कम 60 वर्ष')
    elif key=='k' and p.age>28 and not p.relax:
        missing.append('आयु सीमा का विकल्प')
    else:
        passed.append('उम्र')
    if key!='e':
        check(p.resident,'y','बिहार का स्थायी निवास')
    if key=='k':
        check(p.tenth,'y','दसवीं पास')
    elif key=='e':
        check(p.worker,'y','असंगठित कामगार')
        check(p.member,'n','सरकारी सेवा या सूचीबद्ध सदस्यता नहीं')
        check(p.tax,'n','आयकरदाता नहीं')
    else:
        check(p.pension,'n','सरकारी वेतन या अन्य सरकारी पेंशन नहीं मिलती')
    return {'key':key,'pass':passed,'missing':missing,'fail':fail,'rank':2 if fail else 1 if missing else 0}


