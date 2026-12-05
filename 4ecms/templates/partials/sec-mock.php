<?php $mock = $mock ?? 'menu'; if ($mock === 'cal'): ?>
<div class="sec-mock m-cal" aria-hidden="true"><div class="mm-head"><b>Klinik Randevu</b><span>Kasım</span></div><div class="cal"></div><div class="slots"><i>09:30</i><i class="on">11:00</i><i>14:30</i><i>16:00</i></div></div>
<?php elseif ($mock === 'shop'): ?>
<div class="sec-mock m-shop" aria-hidden="true"><div class="mm-head"><b>Yerel Mağaza</b><span>Sepet 2</span></div><div class="grid4"><div><span class="pic p2"></span><b></b><u>Ürün</u></div><div><span class="pic p1"></span><b></b><u>Ürün</u></div><div><span class="pic p3"></span><b></b><u>Ürün</u></div><div><span class="pic p4"></span><b></b><u>Ürün</u></div></div></div>
<?php else: ?>
<div class="sec-mock m-menu" aria-hidden="true"><div class="mm-head"><b>Kafe Lezzet</b><span>QR</span></div><div class="mm-cats"><i class="on">Kahve</i><i>Tatlı</i><i>Kahvaltı</i></div>
<div class="mm-item"><span class="pic p1"></span><div><b></b><em></em></div><u>Menü</u></div><div class="mm-item"><span class="pic p2"></span><div><b></b><em></em></div><u>Menü</u></div><div class="mm-item"><span class="pic p3"></span><div><b></b><em></em></div><u>Menü</u></div></div>
<?php endif; ?>
