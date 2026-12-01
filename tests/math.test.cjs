const test=require('node:test'), assert=require('node:assert/strict');
const calc = require('../web/calc.js');
test('acepta pesos chilenos con separadores, símbolo y espacios',()=>{
 for(const s of ['100000','100.000','100 000','$ 100.000']) assert.equal(calc.parse(s),100000);
 assert.equal(calc.parse('0'),0);
});
test('rechaza números negativos, decimales u otras entradas dudosas',()=>{
 for(const s of ['','-10','12,50','12.50','1e3','--','1.2.3','1000000000000']) assert.equal(calc.parse(s),null,s);
});
test('resta 19% del cobro sin incrementar ni modificar lo cobrado',()=>{
 assert.deepEqual(calc.compute(100000,true,[12000,35000]), {iva:19000,other:47000,total:66000,profit:34000});
 assert.deepEqual(calc.compute(100000,true,[]), {iva:19000,other:0,total:19000,profit:81000});
});
test('sin IVA, solo se restan los gastos ingresados',()=>assert.equal(calc.compute(100000,false,[10000]).profit,90000));
test('permite pérdidas, cero y redondea al peso',()=>{
 assert.equal(calc.compute(900,false,[1000]).profit,-100);
 assert.equal(calc.compute(900,false,[900]).profit,0);
 assert.equal(calc.compute(0,true,[]).iva,0);
 assert.equal(calc.compute(50,true,[]).iva,10);
 assert.equal(calc.compute(1,true,[]).iva,0);
});
test('mostrar pesos locales',()=>{
 assert.equal(calc.money(1234),'$1.234');
 assert.equal(calc.money(-1234),'−$1.234');
});
