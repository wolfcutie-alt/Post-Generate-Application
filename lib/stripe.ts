import Stripe from 'stripe'

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error('STRIPE_SECRET_KEY is not set')
}

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: '2024-12-18.acacia',
  typescript: true,
})

export const getStripeCustomerId = async (userId: string): Promise<string | null> => {
  // This function should fetch the Stripe customer ID from your database
  // For now, we'll search for existing customers by listing and filtering
  // You should store this in your Supabase database in a real implementation
  
  try {
    // Search for existing customer by listing all customers and filtering by metadata
    // Note: This is inefficient for large numbers of customers - consider storing customer ID in database
    const customers = await stripe.customers.list({
      limit: 100, // Adjust based on your needs
    })

    // Filter customers by userId in metadata
    const existingCustomer = customers.data.find(
      (customer) => customer.metadata?.userId === userId
    )

    if (existingCustomer) {
      return existingCustomer.id
    }

    // Create new customer if not found
    const customer = await stripe.customers.create({
      metadata: { userId },
    })

    return customer.id
  } catch (error) {
    console.error('Error getting Stripe customer:', error)
    return null
  }
}

