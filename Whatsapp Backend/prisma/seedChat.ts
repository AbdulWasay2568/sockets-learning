import { prisma } from '../src/prisma/prisma.client';
import { CreateChatDto } from '../src/modules/chat/chat.interface';
import { CreateMessageDto } from '../src/modules/chat/message.interface';
import { MessageType } from '../src/shared/interfaces/enum.interface';
import * as chatService from '../src/modules/chat/chat.service';
import * as messageService from '../src/modules/chat/message.service';

async function main() {
    const user1Id = 1;
    const user2Id = 2;

    console.log(`Checking chat between user ${user1Id} and user ${user2Id}...`);

    let chat;
    try {
        // Check if chat exists
        const existingChat = await prisma.chat.findFirst({
            where: {
                OR: [
                    { userAId: user1Id, userBId: user2Id },
                    { userAId: user2Id, userBId: user1Id },
                ],
            },
        });

        if (!existingChat) {
            console.log('Creating new chat...');
            chat = await prisma.chat.create({
                data: {
                    userAId: user1Id,
                    userBId: user2Id,
                },
            });
        } else {
            console.log('Chat already exists.');
            chat = existingChat;
        }

        const chatId = chat.id;

        // Send message from 1 to 2
        console.log('Sending message from User 1 to User 2...');
        await messageService.createMessage({
            chatId,
            senderId: user1Id,
            content: 'Hey wow, how are you?',
            messageType: 'Text' as any
        });

        // Send message from 2 to 1
        console.log('Sending message from User 2 to User 1...');
        await messageService.createMessage({
            chatId,
            senderId: user2Id,
            content: 'I am doing great awd! How about you?',
            messageType: 'Text' as any
        });

        console.log('Successfully created chat and messages!');
    } catch (error) {
        console.error('Error seeding chat:', error);
    } finally {
        await prisma.$disconnect();
    }
}

main();
