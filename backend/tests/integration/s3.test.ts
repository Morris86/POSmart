import { describe, it, expect, afterAll } from '@jest/globals'
import { getObject, deleteObject, addObject, replaceObject } from '../../src/utils/s3'

const TEST_KEY = 'test/integration-test-object.txt'
const REPLACED_KEY = 'test/integration-test-replaced.txt'

const mockBlob: Express.Multer.File = {
  fieldname: 'file',
  originalname: 'test.txt',
  encoding: '7bit',
  mimetype: 'text/plain',
  buffer: Buffer.from('Hello, this is a test object!'),
  size: 29,
  stream: null as any,
  destination: '',
  filename: '',
  path: '',
}

describe('S3 Bucket Integration Tests', () => {

  afterAll(async () => {
    await deleteObject(TEST_KEY)
    await deleteObject(REPLACED_KEY)
  })

  describe('addObject', () => {
    it('should upload an object successfully', async () => {
      const url = await addObject(TEST_KEY, mockBlob)
      expect(url).toContain(TEST_KEY)
    })

    it('should return undefined if no blob is provided', async () => {
      const url = await addObject(TEST_KEY)
      expect(url).toBeUndefined()
    })
  })

  describe('getObject', () => {
    it('should retrieve an uploaded object', async () => {
      const content = await getObject(TEST_KEY)
      expect(content).toBeTruthy()
    })

    it('should return null for a non-existent object', async () => {
      const content = await getObject('non-existent-key.txt')
      expect(content).toBeNull()
    })
  })

  describe('replaceObject', () => {
    it('should replace an existing object', async () => {
      const url = await replaceObject(TEST_KEY, REPLACED_KEY, mockBlob)
      expect(url).toContain(REPLACED_KEY)
    })

    it('should upload even if the old object does not exist', async () => {
      const url = await replaceObject('non-existent-key.txt', REPLACED_KEY, mockBlob)
      expect(url).toContain(REPLACED_KEY)
    })
  })

  describe('deleteObject', () => {
    it('should delete an existing object', async () => {
      await expect(deleteObject(REPLACED_KEY)).resolves.not.toThrow()
    })

    it('should not throw when deleting a non-existent object', async () => {
      await expect(deleteObject('non-existent-key.txt')).resolves.not.toThrow()
    })
  })
})