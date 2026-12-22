import MockAdapter from 'axios-mock-adapter'
import { client } from './client'
import { fanartsMock, galleryMock, pricesMock, commissionExtrasMock, patreonTiersMock, waitlistMock, availableTagsMock } from './mockData'
import { paginateArtworks } from './paginate'

const mock = new MockAdapter(client, { delayResponse: 400 })

mock.onGet('/gallery').reply((config) => {
  const page = Number(config.params?.page) || 1
  const perPage = Number(config.params?.perPage) || undefined
  const tags: string[] = config.params?.tags
    ? String(config.params.tags).split(',').filter(Boolean)
    : []
  return [200, paginateArtworks(galleryMock, { page, perPage, tags })]
})

mock.onGet('/fanarts').reply((config) => {
  const page = Number(config.params?.page) || 1
  const perPage = Number(config.params?.perPage) || undefined
  return [200, paginateArtworks(fanartsMock, { page, perPage })]
})

mock.onGet('/tags').reply(200, availableTagsMock)
mock.onGet('/commissions/prices').reply(200, pricesMock)
mock.onGet('/commissions/extras').reply(200, commissionExtrasMock)
mock.onGet('/patreon/tiers').reply(200, patreonTiersMock)
mock.onGet('/waitlist').reply(200, waitlistMock)
