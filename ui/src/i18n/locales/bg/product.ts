// The product page: the verdict, the price history graph and the purchases.
export const product = {
  backToSearch: 'Към търсенето',
  title: 'Продукт',
  loadFailed: 'Неуспешно зареждане на цените',
  tryAgain: 'Моля, опитайте отново по-късно.',
  notFound: 'Продуктът не беше намерен.',
  notFoundHint: 'Може да е изтрит или връзката да е грешна.',
  neverBought: 'Още не сте купували този продукт.',
  noUnitPrice:
    'Покупките на този продукт нямат записано количество, затова няма цена за единица.',
  verdict: {
    label: 'Оценка на цената',
    typical: 'Обичайна цена',
    lowest: 'Най-ниска',
    last: 'Последна',
    usualStore: 'Обикновено от',
    byStore: 'По магазини',
    basedOn_one: 'От {{count}} покупка',
    basedOn_other: 'От {{count}} покупки',
    perPiece: 'Цена за брой (опаковка), независимо от размера ѝ.',
    noStore: 'Без магазин',
  },
  assumed_one:
    '{{count}} от {{total}} цени приема количество 1: стара покупка без записано количество.',
  assumed_other:
    '{{count}} от {{total}} цени приемат количество 1: стари покупки без записано количество.',
  chart: {
    title: 'Цена във времето',
    label: 'Графика на цената за единица във времето',
    assumedLegend: 'Прието количество',
    point: '{{price}}, {{store}}, {{date}}',
  },
  purchases: {
    title: 'Покупки',
    discount: 'намаление {{amount}}',
    notCompared: 'Не е включена в оценката',
    quantityAssumed: 'Количеството не е записано: стара покупка, приета за 1',
  },
};
