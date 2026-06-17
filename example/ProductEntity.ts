import { DataverseTable, PrimaryKey, StringColumn, IntegerColumn, OptionSetColumn, LookupColumn, BooleanColumn, DateTimeColumn, MultilineTextColumn } from 'dataverse-orm'

@DataverseTable('qcrm_product', { displayName: 'Product' })
export class ProductEntity {
  @PrimaryKey()
  qcrm_productid!: string

  @StringColumn({ displayName: 'Product Name', maxLength: 100, required: true })
  qcrm_name!: string

  @IntegerColumn({ displayName: 'Price THB' })
  qcrm_price!: number

  @BooleanColumn({ displayName: 'Is Active' })
  qcrm_isactive!: boolean

  @DateTimeColumn({ displayName: 'Launch Date' })
  qcrm_launchdate!: string

  @OptionSetColumn({ displayName: 'Status', options: { 1: 'Active', 2: 'Inactive', 3: 'Discontinued' } })
  qcrm_status!: number

  @LookupColumn({ target: 'qcrm_category', displayName: 'Category' })
  qcrm_categoryid!: string

  @MultilineTextColumn({ displayName: 'Description', maxLength: 2000 })
  qcrm_description!: string
}
