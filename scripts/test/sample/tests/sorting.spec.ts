import { expect, test } from '../fixtures';

test('SD-SORT-01 [SORT-1] products start in A to Z order', async ({ shopper: page }) => {
  await expect(page.getByTestId('active-option')).toHaveText('Name (A to Z)');
  await expect(page.getByTestId('inventory-item-name')).toHaveText([
    'Sauce Labs Backpack',
    'Sauce Labs Bike Light',
    'Sauce Labs Bolt T-Shirt',
    'Sauce Labs Fleece Jacket',
    'Sauce Labs Onesie',
    'Test.allTheThings() T-Shirt (Red)',
  ]);
});

test('SD-SORT-02 [SORT-1] A to Z can be selected again', async ({ shopper: page }) => {
  await page.getByTestId('product-sort-container').selectOption('za');
  await expect(page.getByTestId('inventory-item-name')).toHaveText([
    'Test.allTheThings() T-Shirt (Red)',
    'Sauce Labs Onesie',
    'Sauce Labs Fleece Jacket',
    'Sauce Labs Bolt T-Shirt',
    'Sauce Labs Bike Light',
    'Sauce Labs Backpack',
  ]);
  await page.getByTestId('product-sort-container').selectOption('az');
  await expect(page.getByTestId('inventory-item-name')).toHaveText([
    'Sauce Labs Backpack',
    'Sauce Labs Bike Light',
    'Sauce Labs Bolt T-Shirt',
    'Sauce Labs Fleece Jacket',
    'Sauce Labs Onesie',
    'Test.allTheThings() T-Shirt (Red)',
  ]);
});

test('SD-SORT-03 [SORT-2] Z to A reverses the names', async ({ shopper: page }) => {
  await page.getByTestId('product-sort-container').selectOption('za');
  await expect(page.getByTestId('inventory-item-name')).toHaveText([
    'Test.allTheThings() T-Shirt (Red)',
    'Sauce Labs Onesie',
    'Sauce Labs Fleece Jacket',
    'Sauce Labs Bolt T-Shirt',
    'Sauce Labs Bike Light',
    'Sauce Labs Backpack',
  ]);
});

test('SD-SORT-04 [SORT-3] low to high sorts the prices upwards', async ({ shopper: page }) => {
  await page.getByTestId('product-sort-container').selectOption('lohi');
  await expect(page.getByTestId('inventory-item-price')).toHaveText(['$7.99', '$9.99', '$15.99', '$15.99', '$29.99', '$49.99']);
});

test('SD-SORT-05 [SORT-4] high to low sorts the prices downwards', async ({ shopper: page }) => {
  await page.getByTestId('product-sort-container').selectOption('hilo');
  await expect(page.getByTestId('inventory-item-price')).toHaveText(['$49.99', '$29.99', '$15.99', '$15.99', '$9.99', '$7.99']);
});

test('SD-SORT-06 [SORT-5] the control names the order in use', async ({ shopper: page }) => {
  const sort = page.getByTestId('product-sort-container');
  const active = page.getByTestId('active-option');
  await sort.selectOption('za');
  await expect(active).toHaveText('Name (Z to A)');
  await sort.selectOption('lohi');
  await expect(active).toHaveText('Price (low to high)');
  await sort.selectOption('hilo');
  await expect(active).toHaveText('Price (high to low)');
  await sort.selectOption('az');
  await expect(active).toHaveText('Name (A to Z)');
});
